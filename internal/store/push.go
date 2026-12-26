package store

import (
	"context"
	"database/sql"
	"encoding/json/v2"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type PushState = queries.PushState

type PushDevice struct {
	ID        int64      `json:"id"`
	User      string     `json:"-"`
	Name      string     `json:"name"`
	Endpoint  string     `json:"endpoint"`
	P256dh    string     `json:"-"`
	Auth      string     `json:"-"`
	Repos     []string   `json:"repos"`
	Events    []string   `json:"events"`
	CreatedAt time.Time  `json:"created_at"`
	SentAt    *time.Time `json:"sent_at" doc:"When a notification last reached the push service."`
	Error     string     `json:"error" doc:"Why the last notification failed; empty when it was sent."`
}

func (s *Store) PushState(ctx context.Context) (PushState, error) {
	state, err := s.queries.GetPushState(ctx)
	return state, notFound(err)
}

func (s *Store) SetPushKey(ctx context.Context, publicKey string, privateKey []byte) error {
	latest, err := s.queries.LatestEventID(ctx)
	if err != nil {
		return err
	}
	return s.queries.SetPushState(ctx, queries.SetPushStateParams{
		PublicKey:  publicKey,
		PrivateKey: privateKey,
		EventID:    latest,
	})
}

func (s *Store) SetPushEvent(ctx context.Context, id int64) error {
	return s.queries.SetPushEvent(ctx, id)
}

func pushDeviceFromRow(row queries.PushDevice) (PushDevice, error) {
	device := PushDevice{
		ID:        row.ID,
		User:      row.User,
		Name:      row.Name,
		Endpoint:  row.Endpoint,
		P256dh:    row.P256dh,
		Auth:      row.Auth,
		CreatedAt: row.CreatedAt,
		Error:     row.Error,
	}
	if row.SentAt.Valid {
		device.SentAt = &row.SentAt.Time
	}
	if err := json.Unmarshal([]byte(row.Repos), &device.Repos); err != nil {
		return device, err
	}
	return device, json.Unmarshal([]byte(row.Events), &device.Events)
}

func (s *Store) SavePushDevice(ctx context.Context, device PushDevice) (PushDevice, error) {
	repos, err := json.Marshal(device.Repos, storedJSON)
	if err != nil {
		return PushDevice{}, err
	}
	events, err := json.Marshal(device.Events, storedJSON)
	if err != nil {
		return PushDevice{}, err
	}
	row, err := s.queries.SavePushDevice(ctx, queries.SavePushDeviceParams{
		User:      device.User,
		Name:      device.Name,
		Endpoint:  device.Endpoint,
		P256dh:    device.P256dh,
		Auth:      device.Auth,
		Repos:     string(repos),
		Events:    string(events),
		CreatedAt: now(),
	})
	if err != nil {
		return PushDevice{}, err
	}
	return pushDeviceFromRow(row)
}

func (s *Store) PushDevices(ctx context.Context) ([]PushDevice, error) {
	rows, err := s.queries.ListPushDevices(ctx)
	if err != nil {
		return nil, err
	}
	devices := []PushDevice{}
	for _, row := range rows {
		device, err := pushDeviceFromRow(row)
		if err != nil {
			return nil, err
		}
		devices = append(devices, device)
	}
	return devices, nil
}

func (s *Store) PushDevice(ctx context.Context, user string, id int64) (PushDevice, error) {
	row, err := s.queries.GetPushDevice(ctx, queries.GetPushDeviceParams{User: user, ID: id})
	if err != nil {
		return PushDevice{}, notFound(err)
	}
	return pushDeviceFromRow(row)
}

func (s *Store) PushDeviceSent(ctx context.Context, id int64) error {
	return s.queries.PushDeviceSent(ctx, queries.PushDeviceSentParams{
		SentAt: sql.NullTime{Time: now(), Valid: true},
		ID:     id,
	})
}

func (s *Store) PushDeviceFailed(ctx context.Context, id int64, problem string) error {
	return s.queries.PushDeviceFailed(ctx, queries.PushDeviceFailedParams{Error: problem, ID: id})
}

func (s *Store) DeletePushDevice(ctx context.Context, user string, id int64) error {
	return deleted(s.queries.DeletePushDevice(ctx, queries.DeletePushDeviceParams{User: user, ID: id}))
}
