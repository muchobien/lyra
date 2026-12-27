package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

const (
	startTTL     = 10 * time.Minute
	startWaiting = "waiting"
	startFailed  = "failed"
)

type Start struct {
	ID        int64     `json:"id"`
	Machine   string    `json:"machine"`
	Agent     string    `json:"agent,omitzero" doc:"The agent to start; without it, the machine's default."`
	Model     string    `json:"model,omitzero"`
	Effort    string    `json:"effort,omitzero"`
	State     string    `json:"state" doc:"waiting, expired or failed"`
	Reason    string    `json:"reason" doc:"Why it failed."`
	CreatedAt time.Time `json:"created_at"`
	ExpiresAt time.Time `json:"expires_at"`
}

type StartTerms struct {
	Machine string `json:"machine" doc:"The machine the issue is assigned to."`
	Title   string `json:"title" doc:"The title that was read."`
	Body    string `json:"body" doc:"The text that was read."`
	Agent   string `json:"agent,omitzero" doc:"An agent the machine offers; without it, the machine's default."`
	Model   string `json:"model,omitzero" doc:"One of the agent's models; without it, the agent's default."`
	Effort  string `json:"effort,omitzero" doc:"One of the model's efforts; needs model."`
}

func loadStart(ctx context.Context, q *queries.Queries, itemID int64) (*Start, error) {
	row, err := q.GetStart(ctx, itemID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	start := &Start{
		ID:        row.ID,
		Machine:   row.Machine,
		Agent:     row.Agent,
		Model:     row.Model,
		Effort:    row.Effort,
		State:     startWaiting,
		Reason:    row.Reason,
		CreatedAt: row.CreatedAt,
		ExpiresAt: row.ExpiresAt,
	}
	switch {
	case row.Reason != "":
		start.State = startFailed
	case !row.ExpiresAt.After(now()):
		start.State = "expired"
	}
	return start, nil
}

func startMachine(ctx context.Context, q *queries.Queries, assignees []string) (string, error) {
	machine := ""
	for _, assignee := range assignees {
		known, err := q.IsMachine(ctx, assignee)
		if err != nil {
			return "", err
		}
		if !known {
			continue
		}
		if machine != "" {
			return "", nil
		}
		machine = assignee
	}
	return machine, nil
}

func (s *Store) StartMachine(ctx context.Context, item Item) (string, error) {
	return startMachine(ctx, s.queries, item.Assignees)
}

func checkStart(ctx context.Context, q *queries.Queries, row queries.Item, claim *Claim, terms StartTerms) error {
	if row.State != "open" {
		return InvalidError(fmt.Sprintf("#%d is %s", row.Number, row.State))
	}
	if claim != nil && claim.State != claimStale {
		return heldBy(row.Number, claim)
	}
	assignees, err := q.ListItemAssignees(ctx, row.ID)
	if err != nil {
		return err
	}
	machine, err := startMachine(ctx, q, assignees)
	if err != nil {
		return err
	}
	if machine == "" {
		return InvalidError(fmt.Sprintf("#%d isn't assigned to exactly one machine", row.Number))
	}
	if terms.Machine != machine || terms.Title != row.Title || terms.Body != row.Body {
		return InvalidError(fmt.Sprintf("#%d changed after it was read; read it again", row.Number))
	}
	return checkAgent(ctx, q, terms)
}

func (s *Store) CheckStart(ctx context.Context, repo string, number int64, terms StartTerms) error {
	return s.inTx(ctx, func(q *queries.Queries) error {
		row, err := getItem(ctx, q, "issue", repo, number)
		if err != nil {
			return err
		}
		claim, err := loadClaim(ctx, q, row.ID)
		if err != nil {
			return err
		}
		return checkStart(ctx, q, row, claim, terms)
	})
}

func (s *Store) RequestStart(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	terms StartTerms,
) (Item, int64, error) {
	return s.changeClaim(ctx, repo, number, actor, func(
		q *queries.Queries,
		row queries.Item,
		claim *Claim,
	) (string, claimEvent, error) {
		if err := checkStart(ctx, q, row, claim, terms); err != nil {
			return "", claimEvent{}, err
		}
		at := now()
		id, err := q.SetStart(ctx, queries.SetStartParams{
			ItemID:    row.ID,
			Machine:   terms.Machine,
			Agent:     terms.Agent,
			Model:     terms.Model,
			Effort:    terms.Effort,
			CreatedAt: at,
			ExpiresAt: at.Add(startTTL),
		})
		return "issue.start_requested", claimEvent{Machine: terms.Machine, Start: id, State: startWaiting}, err
	})
}

func checkTask(ctx context.Context, q *queries.Queries, repo string, terms StartTerms) error {
	machine, err := loadMachine(ctx, q, terms.Machine)
	if err != nil && !errors.Is(err, ErrNotFound) {
		return err
	}
	if machine.Inbox != repo {
		return InvalidError(fmt.Sprintf("%s doesn't start the issues of %s", terms.Machine, repo))
	}
	return checkAgent(ctx, q, terms)
}

func (s *Store) CheckTask(ctx context.Context, repo string, terms StartTerms) error {
	return s.inTx(ctx, func(q *queries.Queries) error {
		return checkTask(ctx, q, repo, terms)
	})
}

func (s *Store) CreateTask(ctx context.Context, repo string, actor Actor, terms StartTerms) (Item, int64, error) {
	var item Item
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		if err := checkTask(ctx, q, repo, terms); err != nil {
			return err
		}
		assignees := []string{terms.Machine}
		row, err := createItem(ctx, q, "issue", repo, actor, terms.Title, terms.Body, nil, assignees)
		if err != nil {
			return err
		}
		at := now()
		start, err := q.SetStart(ctx, queries.SetStartParams{
			ItemID:    row.ID,
			Machine:   terms.Machine,
			Agent:     terms.Agent,
			Model:     terms.Model,
			Effort:    terms.Effort,
			CreatedAt: at,
			ExpiresAt: at.Add(startTTL),
		})
		if err != nil {
			return err
		}
		if item, err = loadItem(ctx, q, row); err != nil {
			return err
		}
		opened := itemOpenedEvent{Assignees: item.Assignees, Labels: item.Labels, Number: row.Number, Title: row.Title}
		if _, err := addEvent(ctx, q, "issue.opened", repo, row.Number, actor, opened); err != nil {
			return err
		}
		eventID, err = addEvent(ctx, q, "issue.start_requested", repo, row.Number, actor, claimEvent{
			Machine: terms.Machine, Number: row.Number, Start: start, State: startWaiting,
		})
		return err
	})
	return item, eventID, err
}

func useStart(ctx context.Context, q *queries.Queries, row queries.Item, id int64, machine string) error {
	start, err := loadStart(ctx, q, row.ID)
	if err != nil {
		return err
	}
	if start == nil || start.ID != id || start.State != startWaiting {
		return InvalidError(fmt.Sprintf("start request %d is no longer waiting", id))
	}
	if start.Machine != machine {
		return InvalidError(fmt.Sprintf("start request %d is for %s", id, start.Machine))
	}
	return nil
}
