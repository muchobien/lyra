package store

import (
	"cmp"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

const claimStale = "stale"

type Claim struct {
	State     string    `json:"state"`
	Note      string    `json:"note"`
	Holder    Actor     `json:"holder"`
	ClaimedAt time.Time `json:"claimed_at"`
	RenewedAt time.Time `json:"renewed_at"`
	ExpiresAt time.Time `json:"expires_at"`
}

type ClaimEdit struct {
	State *string
	Note  *string
	TTL   time.Duration
}

type claimEvent struct {
	Machine string `json:"machine"`
	Note    string `json:"note"`
	Number  int64  `json:"number"`
	Reason  string `json:"reason,omitzero"`
	Start   int64  `json:"start,omitzero"`
	State   string `json:"state"`
}

func claimFromRow(row queries.ItemClaim) *Claim {
	claim := &Claim{
		State: row.State,
		Note:  row.Note,
		Holder: Actor{
			User: row.User, Via: row.Via, Agent: row.Agent, Session: row.Session, Machine: row.Machine, Chat: row.Chat,
		},
		ClaimedAt: row.ClaimedAt,
		RenewedAt: row.RenewedAt,
		ExpiresAt: row.ExpiresAt,
	}
	if !row.ExpiresAt.After(now()) {
		claim.State = claimStale
	}
	return claim
}

func loadClaim(ctx context.Context, q *queries.Queries, itemID int64) (*Claim, error) {
	row, err := q.GetClaim(ctx, itemID)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return claimFromRow(row), nil
}

func heldBy(number int64, claim *Claim) error {
	name := claim.Holder.User
	if claim.Holder.Agent != "" {
		name = claim.Holder.Agent
	}
	if claim.Holder.Machine != "" {
		name += " on " + claim.Holder.Machine
	}
	return InvalidError(fmt.Sprintf("#%d is claimed by %s", number, name))
}

func (s *Store) changeClaim(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	change func(q *queries.Queries, row queries.Item, claim *Claim) (string, claimEvent, error),
) (Item, int64, error) {
	var item Item
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		row, err := getItem(ctx, q, "issue", repo, number)
		if err != nil {
			return err
		}
		claim, err := loadClaim(ctx, q, row.ID)
		if err != nil {
			return err
		}
		action, data, err := change(q, row, claim)
		if err != nil {
			return err
		}
		if action != "" {
			data.Number = number
			if eventID, err = addEvent(ctx, q, action, repo, number, actor, data); err != nil {
				return err
			}
			row.UpdatedAt = now()
			if err := q.TouchItem(ctx, queries.TouchItemParams{UpdatedAt: row.UpdatedAt, ID: row.ID}); err != nil {
				return err
			}
		}
		item, err = loadItem(ctx, q, row)
		return err
	})
	return item, eventID, err
}

func (s *Store) ClaimIssue(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	state, note string,
	ttl time.Duration,
	start int64,
) (Item, int64, error) {
	return s.changeClaim(ctx, repo, number, actor, func(
		q *queries.Queries,
		row queries.Item,
		claim *Claim,
	) (string, claimEvent, error) {
		if row.State != "open" {
			return "", claimEvent{}, InvalidError(fmt.Sprintf("#%d is %s", number, row.State))
		}
		if claim != nil && claim.State != claimStale {
			return "", claimEvent{}, heldBy(number, claim)
		}
		if start != 0 {
			if err := useStart(ctx, q, row, start, actor.Machine); err != nil {
				return "", claimEvent{}, err
			}
		}
		if err := q.DeleteStart(ctx, row.ID); err != nil {
			return "", claimEvent{}, err
		}
		if err := q.DeleteMessage(ctx, row.ID); err != nil {
			return "", claimEvent{}, err
		}
		at := now()
		err := q.SetClaim(ctx, queries.SetClaimParams{
			ItemID:    row.ID,
			State:     state,
			Note:      note,
			User:      actor.User,
			Via:       actor.Via,
			Agent:     actor.Agent,
			Session:   actor.Session,
			Machine:   actor.Machine,
			Chat:      actor.Chat,
			Ttl:       int64(ttl / time.Second),
			ClaimedAt: at,
			RenewedAt: at,
			ExpiresAt: at.Add(ttl),
		})
		return "issue.claimed", claimEvent{Machine: actor.Machine, Note: note, Start: start, State: state}, err
	})
}

func (s *Store) RenewClaim(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	edit ClaimEdit,
) (Item, int64, error) {
	return s.changeClaim(ctx, repo, number, actor, func(
		q *queries.Queries,
		row queries.Item,
		claim *Claim,
	) (string, claimEvent, error) {
		if claim == nil {
			return "", claimEvent{}, InvalidError(fmt.Sprintf("#%d isn't claimed", number))
		}
		if claim.Holder.User != actor.User || claim.Holder.Machine != actor.Machine {
			return "", claimEvent{}, heldBy(number, claim)
		}
		stored, err := q.GetClaim(ctx, row.ID)
		if err != nil {
			return "", claimEvent{}, err
		}
		at := now()
		update := queries.RenewClaimParams{
			ItemID:    row.ID,
			State:     stored.State,
			Note:      stored.Note,
			Chat:      cmp.Or(actor.Chat, stored.Chat),
			Ttl:       stored.Ttl,
			RenewedAt: at,
		}
		if edit.State != nil {
			update.State = *edit.State
		}
		if edit.Note != nil {
			update.Note = *edit.Note
		}
		if edit.TTL != 0 {
			update.Ttl = int64(edit.TTL / time.Second)
		}
		update.ExpiresAt = at.Add(time.Duration(update.Ttl) * time.Second)
		if err := q.RenewClaim(ctx, update); err != nil {
			return "", claimEvent{}, err
		}
		if update.State == claim.State && update.Note == claim.Note {
			return "", claimEvent{}, nil
		}
		data := claimEvent{Machine: actor.Machine, Note: update.Note, State: update.State}
		return "issue.claim_changed", data, nil
	})
}

func (s *Store) ReleaseClaim(
	ctx context.Context,
	repo string,
	number int64,
	actor Actor,
	force bool,
	reason string,
) (Item, int64, error) {
	return s.changeClaim(ctx, repo, number, actor, func(
		q *queries.Queries,
		row queries.Item,
		claim *Claim,
	) (string, claimEvent, error) {
		if claim == nil {
			return "", claimEvent{}, InvalidError(fmt.Sprintf("#%d isn't claimed", number))
		}
		if !force && (claim.Holder.User != actor.User || claim.Holder.Machine != actor.Machine) {
			return "", claimEvent{}, heldBy(number, claim)
		}
		data := claimEvent{Machine: claim.Holder.Machine, Note: claim.Note, State: claim.State}
		if err := q.DeleteClaim(ctx, row.ID); err != nil || reason == "" {
			return "issue.released", data, err
		}
		at := now()
		data.Reason, data.State = reason, startFailed
		_, err := q.SetStart(ctx, queries.SetStartParams{
			ItemID:    row.ID,
			Machine:   data.Machine,
			Reason:    reason,
			CreatedAt: at,
			ExpiresAt: at,
		})
		return "issue.start_failed", data, err
	})
}

func (s *Store) ExpireClaims(ctx context.Context, actor Actor) error {
	rows, err := s.queries.ListExpiredClaims(ctx, now())
	if err != nil || len(rows) == 0 {
		return err
	}
	return s.inTx(ctx, func(q *queries.Queries) error {
		rows, err := q.ListExpiredClaims(ctx, now())
		if err != nil {
			return err
		}
		for _, row := range rows {
			if err := q.MarkClaimExpired(ctx, row.ItemClaim.ItemID); err != nil {
				return err
			}
			data := claimEvent{
				Machine: row.ItemClaim.Machine,
				Note:    row.ItemClaim.Note,
				Number:  row.Item.Number,
				State:   claimStale,
			}
			_, err := addEvent(ctx, q, "issue.claim_expired", row.Item.Repo, row.Item.Number, actor, data)
			if err != nil {
				return err
			}
		}
		return nil
	})
}
