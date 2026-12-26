package store

import (
	"context"
	"database/sql"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type Passkey struct {
	ID         int64      `json:"id"`
	Name       string     `json:"name"`
	Credential string     `json:"-"`
	CreatedAt  time.Time  `json:"created_at"`
	UsedAt     *time.Time `json:"used_at"`
}

func passkeyFromRow(row queries.Passkey) Passkey {
	passkey := Passkey{ID: row.ID, Name: row.Name, Credential: row.Credential, CreatedAt: row.CreatedAt}
	if row.UsedAt.Valid {
		passkey.UsedAt = &row.UsedAt.Time
	}
	return passkey
}

func (s *Store) Passkeys(ctx context.Context, user string) ([]Passkey, error) {
	rows, err := s.queries.ListPasskeys(ctx, user)
	if err != nil {
		return nil, err
	}
	passkeys := []Passkey{}
	for _, row := range rows {
		passkeys = append(passkeys, passkeyFromRow(row))
	}
	return passkeys, nil
}

func (s *Store) CreatePasskey(ctx context.Context, user, name, credential string, first bool) (Passkey, error) {
	var passkey Passkey
	err := s.inTx(ctx, func(q *queries.Queries) error {
		if first {
			count, err := q.CountPasskeys(ctx, user)
			if err != nil {
				return err
			}
			if count > 0 {
				return InvalidError("another passkey was added first; confirm with that one")
			}
		}
		row, err := q.CreatePasskey(ctx, queries.CreatePasskeyParams{
			User:       user,
			Name:       name,
			Credential: credential,
			CreatedAt:  now(),
		})
		passkey = passkeyFromRow(row)
		return err
	})
	return passkey, err
}

func (s *Store) UsePasskey(ctx context.Context, user string, id int64, credential string) error {
	return deleted(s.queries.UsePasskey(ctx, queries.UsePasskeyParams{
		Credential: credential,
		UsedAt:     sql.NullTime{Time: now(), Valid: true},
		User:       user,
		ID:         id,
	}))
}

func (s *Store) DeletePasskey(ctx context.Context, user string, id int64) error {
	return deleted(s.queries.DeletePasskey(ctx, queries.DeletePasskeyParams{User: user, ID: id}))
}
