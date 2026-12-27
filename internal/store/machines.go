package store

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"slices"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type AgentModel struct {
	ID      string   `json:"id" pattern:"^[A-Za-z0-9]" maxLength:"100"`
	Label   string   `json:"label" maxLength:"100"`
	Efforts []string `json:"efforts" pattern:"^[a-z]+$" doc:"The reasoning efforts it takes."`
}

type MachineAgent struct {
	Name   string       `json:"name" pattern:"^[a-z0-9]" maxLength:"50"`
	Models []AgentModel `json:"models"`
}

type MachineRepo struct {
	Repo     string `json:"repo" maxLength:"200" doc:"The repository on Lyra, as owner/name."`
	Checkout string `json:"checkout" maxLength:"200" doc:"The name a task's repo: line uses for it."`
}

type Machine struct {
	Name   string         `json:"name"`
	Inbox  string         `json:"inbox" doc:"The repository whose issues it starts, as owner/name."`
	Agents []MachineAgent `json:"agents" doc:"The agents it can start, and their models."`
	Repos  []MachineRepo  `json:"repos" doc:"The repositories it has a checkout of."`
	SeenAt time.Time      `json:"seen_at" doc:"When it last reported."`
}

func machineFromRow(row queries.Machine) (Machine, error) {
	machine := Machine{Name: row.Name, Inbox: row.Inbox, SeenAt: row.SeenAt}
	if err := json.Unmarshal([]byte(row.Repos), &machine.Repos); err != nil {
		return machine, err
	}
	return machine, json.Unmarshal([]byte(row.Agents), &machine.Agents)
}

func (s *Store) SaveMachine(ctx context.Context, machine Machine) (Machine, error) {
	agents, err := json.Marshal(machine.Agents, storedJSON)
	if err != nil {
		return Machine{}, err
	}
	repos, err := json.Marshal(machine.Repos, storedJSON)
	if err != nil {
		return Machine{}, err
	}
	row, err := s.queries.SaveMachine(ctx, queries.SaveMachineParams{
		Name:   machine.Name,
		Inbox:  machine.Inbox,
		Agents: string(agents),
		Repos:  string(repos),
		SeenAt: now(),
	})
	if err != nil {
		return Machine{}, err
	}
	return machineFromRow(row)
}

func (s *Store) Machines(ctx context.Context) ([]Machine, error) {
	rows, err := s.queries.ListMachines(ctx)
	if err != nil {
		return nil, err
	}
	machines := []Machine{}
	for _, row := range rows {
		machine, err := machineFromRow(row)
		if err != nil {
			return nil, err
		}
		machines = append(machines, machine)
	}
	return machines, nil
}

func loadMachine(ctx context.Context, q *queries.Queries, name string) (Machine, error) {
	row, err := q.GetMachine(ctx, name)
	if err != nil {
		return Machine{}, notFound(err)
	}
	return machineFromRow(row)
}

func (s *Store) MachineAgents(ctx context.Context, name string) ([]MachineAgent, error) {
	machine, err := loadMachine(ctx, s.queries, name)
	if errors.Is(err, ErrNotFound) {
		return []MachineAgent{}, nil
	}
	return machine.Agents, err
}

func checkAgent(ctx context.Context, q *queries.Queries, terms StartTerms) error {
	if terms.Agent == "" && terms.Model == "" && terms.Effort == "" {
		return nil
	}
	machine, err := loadMachine(ctx, q, terms.Machine)
	if err != nil && !errors.Is(err, ErrNotFound) {
		return err
	}
	for _, agent := range machine.Agents {
		if agent.Name != terms.Agent {
			continue
		}
		if terms.Model == "" && terms.Effort == "" {
			return nil
		}
		for _, model := range agent.Models {
			if model.ID == terms.Model && (terms.Effort == "" || slices.Contains(model.Efforts, terms.Effort)) {
				return nil
			}
		}
	}
	return InvalidError(fmt.Sprintf("%s doesn't offer that agent, model and effort", terms.Machine))
}
