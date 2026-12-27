package store

import (
	"context"
	"database/sql"
	"errors"
	"slices"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type Chat struct {
	ID        string    `json:"id"`
	Machine   string    `json:"machine"`
	State     string    `json:"state" doc:"working, waiting, done, or gone when the machine no longer has it."`
	Message   string    `json:"message" doc:"The last thing its agent said."`
	UpdatedAt time.Time `json:"updated_at"`
}

func (s *Store) WantedChats(ctx context.Context, machine string) ([]string, error) {
	chats, err := s.queries.ListWantedChats(ctx, queries.ListWantedChatsParams{Machine: machine, Machine_2: machine})
	return append([]string{}, chats...), err
}

func (s *Store) SaveChats(ctx context.Context, machine string, chats []Chat) error {
	return s.inTx(ctx, func(q *queries.Queries) error {
		wanted, err := q.ListWantedChats(ctx, queries.ListWantedChatsParams{Machine: machine, Machine_2: machine})
		if err != nil {
			return err
		}
		if err := q.DeleteChats(ctx, machine); err != nil {
			return err
		}
		at := now()
		for _, chat := range chats {
			if !slices.Contains(wanted, chat.ID) {
				continue
			}
			if err := q.SaveChat(ctx, queries.SaveChatParams{
				Machine:   machine,
				ID:        chat.ID,
				State:     chat.State,
				Message:   chat.Message,
				UpdatedAt: at,
			}); err != nil {
				return err
			}
		}
		return nil
	})
}

func (s *Store) ItemChat(ctx context.Context, item Item) (*Chat, error) {
	actor := item.Author
	if item.Kind == "issue" {
		if item.Claim == nil {
			return nil, nil
		}
		actor = item.Claim.Holder
	}
	row, err := s.queries.GetChat(ctx, queries.GetChatParams{Machine: actor.Machine, ID: actor.Chat})
	if errors.Is(err, sql.ErrNoRows) || item.State != "open" {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &Chat{
		ID:        row.ID,
		Machine:   row.Machine,
		State:     row.State,
		Message:   row.Message,
		UpdatedAt: row.UpdatedAt,
	}, nil
}
