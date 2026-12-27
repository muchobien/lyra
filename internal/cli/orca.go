package cli

import (
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"os/exec"
	"strings"
	"time"
)

const orcaTimeout = 30 * time.Second

type orcaAgent struct {
	ID    string `json:"orcaSessionId"`
	State string `json:"state"`
}

func orca[T any](ctx context.Context, args ...string) (T, error) {
	var answer struct {
		OK    bool `json:"ok"`
		Error struct {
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
		err = errors.New("no answer after 30 seconds")
	} else if len(output) > 0 {
		err = json.Unmarshal(output, &answer)
	}
	if err == nil && !answer.OK {
		err = errors.New(answer.Error.Message)
	}
	if err != nil {
		return answer.Result, fmt.Errorf("orca %s %s failed: %w", args[0], args[1], err)
	}
	return answer.Result, nil
}

func startChat(ctx context.Context, folder, prompt string) (string, error) {
	if _, err := orca[any](ctx, "repo", "add", "--path", folder); err != nil {
		return "", err
	}
	launched, err := orca[struct {
		Outcome struct {
			SessionID string `json:"sessionId"`
		} `json:"outcome"`
	}](ctx, "agent", "launch", "--agent", "claude",
		"--worktree", "path:"+folder, "--surface", "chat", "--prompt", prompt)
	return launched.Outcome.SessionID, err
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
