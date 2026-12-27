package cli

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"os/exec"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

const orcaTimeout = 2 * time.Minute

var errChatRefused = errors.New("the chat can't continue; its worktree may have been removed")

type orcaError struct {
	command string
	code    string
	message string
}

func (failure orcaError) Error() string {
	return fmt.Sprintf("orca %s failed: %s", failure.command, failure.message)
}

type orcaAgent struct {
	ID      string `json:"orcaSessionId"`
	State   string `json:"state"`
	Message string `json:"lastAssistantMessage"`
}

func orca[T any](ctx context.Context, args ...string) (T, error) {
	var answer struct {
		OK    bool `json:"ok"`
		Error struct {
			Code    string `json:"code"`
			Message string `json:"message"`
		} `json:"error"`
		Result T `json:"result"`
	}
	path, err := exec.LookPath("orca")
	if err != nil {
		path = "/usr/local/bin/orca"
	}
	ctx, cancel := context.WithTimeout(ctx, orcaTimeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, path, append(args, "--json")...)
	cmd.WaitDelay = time.Second
	output, err := cmd.Output()
	if errors.Is(ctx.Err(), context.DeadlineExceeded) {
		err = errors.New("no answer after 2 minutes")
	} else if len(output) > 0 {
		err = json.Unmarshal(output, &answer)
	}
	if err == nil && !answer.OK {
		return answer.Result, orcaError{args[0] + " " + args[1], answer.Error.Code, answer.Error.Message}
	}
	if err != nil {
		return answer.Result, fmt.Errorf("orca %s %s failed: %w", args[0], args[1], err)
	}
	return answer.Result, nil
}

func startChat(ctx context.Context, folder, name, prompt string, options []string) (string, error) {
	if _, err := orca[any](ctx, "repo", "add", "--path", folder); err != nil {
		return "", err
	}
	args := []string{
		"worktree", "create", "--repo", "path:" + folder, "--name", name, "--no-parent",
		"--surface", "chat", "--prompt", prompt,
	}
	created, err := orca[struct {
		Launch struct {
			Outcome struct {
				SessionID string `json:"sessionId"`
			} `json:"outcome"`
		} `json:"launch"`
	}](ctx, append(args, options...)...)
	return created.Launch.Outcome.SessionID, err
}

func startChatIn(ctx context.Context, folder, worktree, prompt string) (string, error) {
	if _, err := orca[any](ctx, "repo", "add", "--path", folder); err != nil {
		return "", err
	}
	launched, err := orca[struct {
		Outcome struct {
			SessionID string `json:"sessionId"`
		} `json:"outcome"`
	}](ctx, "agent", "launch", "--agent", "claude",
		"--worktree", "path:"+worktree, "--surface", "chat", "--prompt", prompt)
	return launched.Outcome.SessionID, err
}

func listAgents(ctx context.Context) ([]lyraapi.MachineAgent, error) {
	listed, err := orca[[]struct {
		Agent  string `json:"agent"`
		Models []struct {
			ID      string `json:"id"`
			Label   string `json:"label"`
			Efforts []struct {
				Value string `json:"value"`
			} `json:"efforts"`
		} `json:"models"`
	}](ctx, "agent", "models")
	agents := []lyraapi.MachineAgent{}
	for _, found := range listed {
		if len(found.Models) == 0 {
			continue
		}
		agent := lyraapi.MachineAgent{Name: found.Agent, Models: []lyraapi.AgentModel{}}
		for _, model := range found.Models {
			efforts := []string{}
			for _, effort := range model.Efforts {
				efforts = append(efforts, effort.Value)
			}
			agent.Models = append(agent.Models, lyraapi.AgentModel{Id: model.ID, Label: model.Label, Efforts: efforts})
		}
		agents = append(agents, agent)
	}
	return agents, err
}

func sendToChat(ctx context.Context, chat, text string, options ...string) error {
	sent, err := orca[struct {
		Receipt struct {
			RequestID string `json:"requestId"`
		} `json:"receipt"`
	}](ctx, append([]string{"agent", "send", "orca_session_id:" + chat, text}, options...)...)
	if err != nil {
		return err
	}
	waited, err := orca[struct {
		Status string `json:"status"`
	}](ctx, "agent", "wait", sent.Receipt.RequestID, "--timeout", "5")
	if err == nil && waited.Status == "refused" {
		return errChatRefused
	}
	return nil
}

func chatEnded(err error) bool {
	if errors.Is(err, errChatRefused) {
		return true
	}
	failure, ok := errors.AsType[orcaError](err)
	return ok && (failure.code == "agent_unknown" || failure.code == "agent_terminal_unsupported")
}

func listChats(ctx context.Context) (map[string]orcaAgent, error) {
	listed, err := orca[struct {
		Agents []orcaAgent `json:"agents"`
	}](ctx, "agent", "list")
	chats := map[string]orcaAgent{}
	for _, agent := range listed.Agents {
		if agent.ID != "" {
			chats[agent.ID] = agent
		}
	}
	return chats, err
}

func pendingQuestion(ctx context.Context, chat string) (string, error) {
	read, err := orca[struct {
		Entries []struct {
			Text    string `json:"text"`
			Pending bool   `json:"pending"`
		} `json:"entries"`
	}](ctx, "agent", "read", "orca_session_id:"+chat, "--limit", "20")
	questions := []string{}
	for _, entry := range read.Entries {
		if entry.Pending {
			questions = append(questions, entry.Text)
		}
	}
	return strings.Join(questions, "\n"), err
}
