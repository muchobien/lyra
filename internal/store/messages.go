package store

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

const (
	messageStop = "stop"
	messageSent = "sent"
)

type MessageTerms struct {
	Chat string `json:"chat" doc:"The chat that holds the issue's claim."`
	Kind string `json:"kind" enum:"message,stop" doc:"stop asks the chat to stop and releases its claim."`
	Body string `json:"body,omitzero" maxLength:"10000" doc:"What to tell the chat; empty with stop."`
}

type Message struct {
	ID        int64     `json:"id"`
	Machine   string    `json:"machine"`
	Chat      string    `json:"chat"`
	Kind      string    `json:"kind" doc:"message or stop"`
	Body      string    `json:"body"`
	State     string    `json:"state" doc:"waiting, sent, failed or expired"`
	Reason    string    `json:"reason" doc:"Why it failed."`
	CreatedAt time.Time `json:"created_at"`
	ExpiresAt time.Time `json:"expires_at"`
}

type messageEvent struct {
	Body    string `json:"body,omitzero"`
	Kind    string `json:"kind"`
	Machine string `json:"machine"`
	Message int64  `json:"message"`
	Number  int64  `json:"number"`
	Reason  string `json:"reason,omitzero"`
	State   string `json:"state"`
}

func loadMessage(ctx context.Context, q *queries.Queries, itemID int64) (*Message, error) {
	row, err := q.GetMessage(ctx, itemID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	message := &Message{
		ID:        row.ID,
		Machine:   row.Machine,
		Chat:      row.Chat,
		Kind:      row.Kind,
		Body:      row.Body,
		State:     row.State,
		Reason:    row.Reason,
		CreatedAt: row.CreatedAt,
		ExpiresAt: row.ExpiresAt,
	}
	if row.State == startWaiting && !row.ExpiresAt.After(now()) {
		message.State = "expired"
	}
	return message, nil
}

func checkMessage(
	ctx context.Context,
	q *queries.Queries,
	row queries.Item,
	claim *Claim,
	terms MessageTerms,
) error {
	if row.State != "open" {
		return InvalidError(fmt.Sprintf("#%d is %s", row.Number, row.State))
	}
	if claim == nil || claim.State == claimStale || claim.Holder.Chat == "" || claim.Holder.Machine == "" {
		return InvalidError(fmt.Sprintf("no chat is working on #%d", row.Number))
	}
	if claim.Holder.Chat != terms.Chat {
		return InvalidError(fmt.Sprintf("another chat works on #%d now; read it again", row.Number))
	}
	if (terms.Kind == messageStop) != (strings.TrimSpace(terms.Body) == "") {
		return InvalidError("a message needs a body, and stop has none")
	}
	waiting, err := loadMessage(ctx, q, row.ID)
	if err != nil {
		return err
	}
	if waiting != nil && waiting.State == startWaiting && terms.Kind != messageStop {
		return InvalidError(fmt.Sprintf("the last message to #%d is still waiting for %s", row.Number, waiting.Machine))
	}
	return nil
}

func (s *Store) CheckMessage(ctx context.Context, repo string, number int64, terms MessageTerms) error {
	return s.inTx(ctx, func(q *queries.Queries) error {
		row, err := getItem(ctx, q, "issue", repo, number)
		if err != nil {
			return err
		}
		claim, err := loadClaim(ctx, q, row.ID)
		if err != nil {
			return err
		}
		return checkMessage(ctx, q, row, claim, terms)
	})
}

func (s *Store) changeMessage(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	change func(q *queries.Queries, row queries.Item) (string, messageEvent, error),
) (Item, int64, error) {
	var item Item
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		row, err := getItem(ctx, q, "issue", repo, number)
		if err != nil {
			return err
		}
		action, data, err := change(q, row)
		if err != nil {
			return err
		}
		data.Number = number
		if eventID, err = addEvent(ctx, q, action, repo, number, actor, data); err != nil {
			return err
		}
		item, err = loadItem(ctx, q, row)
		return err
	})
	return item, eventID, err
}

func (s *Store) RequestMessage(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	terms MessageTerms,
) (Item, int64, error) {
	return s.changeMessage(ctx, repo, number, actor, func(
		q *queries.Queries,
		row queries.Item,
	) (string, messageEvent, error) {
		claim, err := loadClaim(ctx, q, row.ID)
		if err != nil {
			return "", messageEvent{}, err
		}
		if err := checkMessage(ctx, q, row, claim, terms); err != nil {
			return "", messageEvent{}, err
		}
		at := now()
		id, err := q.SetMessage(ctx, queries.SetMessageParams{
			ItemID:    row.ID,
			Machine:   claim.Holder.Machine,
			Chat:      terms.Chat,
			Kind:      terms.Kind,
			Body:      terms.Body,
			State:     startWaiting,
			CreatedAt: at,
			ExpiresAt: at.Add(startTTL),
		})
		return "issue.message_requested", messageEvent{
			Body: terms.Body, Kind: terms.Kind, Machine: claim.Holder.Machine, Message: id, State: startWaiting,
		}, err
	})
}

func (s *Store) AnswerMessage(
	ctx context.Context,
	repo string,
	number, id int64,
	actor Actor,
	reason string,
) (Item, int64, error) {
	return s.changeMessage(ctx, repo, number, actor, func(
		q *queries.Queries,
		row queries.Item,
	) (string, messageEvent, error) {
		message, err := loadMessage(ctx, q, row.ID)
		if err != nil {
			return "", messageEvent{}, err
		}
		from, state := startWaiting, messageSent
		if reason != "" {
			from, state = messageSent, startFailed
		}
		if message == nil || message.ID != id || message.State != from {
			return "", messageEvent{}, InvalidError(fmt.Sprintf("message %d is no longer %s", id, from))
		}
		if message.Machine != actor.Machine {
			return "", messageEvent{}, InvalidError(fmt.Sprintf("message %d is for %s", id, message.Machine))
		}
		err = q.AnswerMessage(ctx, queries.AnswerMessageParams{State: state, Reason: reason, ID: id})
		return "issue.message_" + state, messageEvent{
			Kind: message.Kind, Machine: message.Machine, Message: id, Reason: reason, State: state,
		}, err
	})
}
