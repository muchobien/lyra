package store

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"embed"
	"encoding/hex"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io/fs"
	"log/slog"
	"strings"
	"sync"
	"time"

	"github.com/pressly/goose/v3"
	_ "modernc.org/sqlite"

	"github.com/muchobien/lyra/internal/store/queries"
)

//go:embed migrations/*.sql
var migrations embed.FS

var ErrNotFound = errors.New("not found")

var storedJSON = json.JoinOptions(
	json.Deterministic(true),
	jsontext.EscapeForHTML(true),
	jsontext.EscapeForJS(true),
	jsontext.AllowInvalidUTF8(true),
)

type Store struct {
	db      *sql.DB
	queries *queries.Queries
	mutex   sync.Mutex
	changed chan struct{}
}

type Actor struct {
	User    string `json:"user"`
	Via     string `json:"via"`
	Agent   string `json:"agent,omitempty"`
	Session string `json:"session,omitempty"`
	Machine string `json:"machine,omitempty"`
	Chat    string `json:"chat,omitempty"`
}

type Repo = queries.Repo

type Key = queries.Key

type Token struct {
	ID         int64      `json:"id"`
	Name       string     `json:"name"`
	User       string     `json:"user"`
	Prefix     string     `json:"prefix"`
	Scope      string     `json:"scope"`
	Repos      []string   `json:"repos"`
	CreatedAt  time.Time  `json:"created_at"`
	ExpiresAt  *time.Time `json:"expires_at"`
	LastUsedAt *time.Time `json:"last_used_at"`
}

type Event struct {
	ID     int64          `json:"id"`
	At     time.Time      `json:"at"`
	Action string         `json:"action"`
	Repo   string         `json:"repo,omitempty"`
	Item   int64          `json:"item,omitzero"`
	Actor  Actor          `json:"actor"`
	Data   jsontext.Value `json:"data"`
}

type nameEvent struct {
	Name string `json:"name"`
}

type numberEvent struct {
	Number int64 `json:"number"`
}

func Open(path string) (*Store, error) {
	source := "file:" + path +
		"?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)" +
		"&_time_format=sqlite&_txlock=immediate"
	db, err := sql.Open("sqlite", source)
	if err != nil {
		return nil, err
	}
	return &Store{db: db, queries: queries.New(db), changed: make(chan struct{})}, nil
}

func (s *Store) Migrate(ctx context.Context) error {
	files, err := fs.Sub(migrations, "migrations")
	if err != nil {
		return err
	}
	provider, err := goose.NewProvider(goose.DialectSQLite3, s.db, files)
	if err != nil {
		return err
	}
	results, err := provider.Up(ctx)
	if err != nil {
		return fmt.Errorf("migrate: %w", err)
	}
	for _, result := range results {
		slog.Info(
			"migrated",
			"version", result.Source.Version,
			"file", result.Source.Path,
			"duration", result.Duration,
		)
	}
	return nil
}

func (s *Store) Close() error {
	return s.db.Close()
}

func now() time.Time {
	return time.Now().UTC()
}

func notFound(err error) error {
	if errors.Is(err, sql.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func deleted(count int64, err error) error {
	if err != nil {
		return err
	}
	if count == 0 {
		return ErrNotFound
	}
	return nil
}

func HashToken(secret string) string {
	sum := sha256.Sum256([]byte(secret))
	return hex.EncodeToString(sum[:])
}

func (s *Store) Changed() <-chan struct{} {
	s.mutex.Lock()
	defer s.mutex.Unlock()
	return s.changed
}

func (s *Store) Notify() {
	s.mutex.Lock()
	defer s.mutex.Unlock()
	close(s.changed)
	s.changed = make(chan struct{})
}

func addEvent(
	ctx context.Context,
	q *queries.Queries,
	action, repo string,
	item int64,
	actor Actor,
	data any,
) (int64, error) {
	encoded, err := json.Marshal(data, storedJSON)
	if err != nil {
		return 0, err
	}
	return q.CreateEvent(ctx, queries.CreateEventParams{
		At:      now(),
		Action:  action,
		Repo:    repo,
		Item:    item,
		User:    actor.User,
		Via:     actor.Via,
		Agent:   actor.Agent,
		Session: actor.Session,
		Machine: actor.Machine,
		Chat:    actor.Chat,
		Data:    string(encoded),
	})
}

func (s *Store) AddEvent(ctx context.Context, action, repo string, actor Actor, data any) (int64, error) {
	id, err := addEvent(ctx, s.queries, action, repo, 0, actor, data)
	if err != nil {
		return 0, err
	}
	s.Notify()
	return id, nil
}

func (s *Store) inTx(ctx context.Context, run func(q *queries.Queries) error) error {
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if err := run(s.queries.WithTx(tx)); err != nil {
		return err
	}
	if err := tx.Commit(); err != nil {
		return err
	}
	s.Notify()
	return nil
}

func eventsFromRows(rows []queries.Event) []Event {
	events := []Event{}
	for _, row := range rows {
		events = append(events, Event{
			ID:     row.ID,
			At:     row.At,
			Action: row.Action,
			Repo:   row.Repo,
			Item:   row.Item,
			Actor: Actor{
				User: row.User, Via: row.Via, Agent: row.Agent,
				Session: row.Session, Machine: row.Machine, Chat: row.Chat,
			},
			Data: jsontext.Value(row.Data),
		})
	}
	return events
}

func (s *Store) EventsAfter(ctx context.Context, id int64, limit int) ([]Event, error) {
	rows, err := s.queries.ListEventsAfter(ctx, queries.ListEventsAfterParams{ID: id, Limit: int64(limit)})
	if err != nil {
		return nil, err
	}
	return eventsFromRows(rows), nil
}

func (s *Store) ItemEvents(ctx context.Context, repo string, item int64) ([]Event, error) {
	rows, err := s.queries.ListItemEvents(ctx, queries.ListItemEventsParams{Repo: repo, Item: item})
	if err != nil {
		return nil, err
	}
	return eventsFromRows(rows), nil
}

type WaitCursor struct {
	Actor   Actor
	EventID int64
}

func (s *Store) WaitCursors(ctx context.Context, repo string, item int64) ([]WaitCursor, error) {
	rows, err := s.queries.ListWaitCursors(ctx, queries.ListWaitCursorsParams{Repo: repo, Item: item})
	if err != nil {
		return nil, err
	}
	cursors := []WaitCursor{}
	for _, row := range rows {
		cursors = append(cursors, WaitCursor{
			Actor:   Actor{User: row.User, Via: row.Via, Agent: row.Agent, Session: row.Session},
			EventID: row.EventID,
		})
	}
	return cursors, nil
}

func (s *Store) SetWaitCursor(ctx context.Context, repo string, item int64, actor Actor, eventID int64) error {
	return s.queries.SetWaitCursor(ctx, queries.SetWaitCursorParams{
		Repo:    repo,
		Item:    item,
		User:    actor.User,
		Via:     actor.Via,
		Agent:   actor.Agent,
		Session: actor.Session,
		EventID: eventID,
	})
}

func (s *Store) LatestEventID(ctx context.Context) (int64, error) {
	return s.queries.LatestEventID(ctx)
}

func (s *Store) Events(ctx context.Context, repo string, limit int) ([]Event, error) {
	var rows []queries.Event
	var err error
	if repo == "" {
		rows, err = s.queries.ListEvents(ctx, int64(limit))
	} else {
		rows, err = s.queries.ListRepoEvents(ctx, queries.ListRepoEventsParams{Repo: repo, Limit: int64(limit)})
	}
	if err != nil {
		return nil, err
	}
	return eventsFromRows(rows), nil
}

func (s *Store) CreateRepo(ctx context.Context, name, description, createdBy string) (Repo, error) {
	return s.queries.CreateRepo(ctx, queries.CreateRepoParams{
		Name:        name,
		Description: description,
		CreatedAt:   now(),
		CreatedBy:   createdBy,
	})
}

func (s *Store) Repo(ctx context.Context, name string) (Repo, error) {
	repo, err := s.queries.GetRepo(ctx, name)
	return repo, notFound(err)
}

func (s *Store) OpenItems(ctx context.Context, repo string) (issues, pulls int64, err error) {
	rows, err := s.queries.CountOpenItems(ctx, repo)
	for _, row := range rows {
		switch row.Kind {
		case "issue":
			issues = row.Count
		case "pr":
			pulls = row.Count
		}
	}
	return issues, pulls, err
}

func (s *Store) Repos(ctx context.Context) ([]Repo, error) {
	repos, err := s.queries.ListRepos(ctx)
	if repos == nil {
		repos = []Repo{}
	}
	return repos, err
}

func (s *Store) SetRepoWorkflows(ctx context.Context, name string, workflows bool) (Repo, error) {
	repo, err := s.queries.SetRepoWorkflows(ctx, queries.SetRepoWorkflowsParams{Workflows: workflows, Name: name})
	return repo, notFound(err)
}

func (s *Store) DeleteRepo(ctx context.Context, name string) error {
	return deleted(s.queries.DeleteRepo(ctx, name))
}

func tokenFromRow(row queries.Token) (Token, error) {
	token := Token{
		ID:        row.ID,
		Name:      row.Name,
		User:      row.User,
		Prefix:    row.Prefix,
		Scope:     row.Scope,
		CreatedAt: row.CreatedAt,
	}
	if err := json.Unmarshal([]byte(row.Repos), &token.Repos); err != nil {
		return token, err
	}
	if row.ExpiresAt.Valid {
		token.ExpiresAt = &row.ExpiresAt.Time
	}
	if row.LastUsedAt.Valid {
		token.LastUsedAt = &row.LastUsedAt.Time
	}
	return token, nil
}

func (s *Store) CreateToken(
	ctx context.Context,
	name, user, secret, scope string,
	repos []string,
	expiresAt *time.Time,
) (Token, error) {
	encodedRepos, err := json.Marshal(repos, storedJSON)
	if err != nil {
		return Token{}, err
	}
	expires := sql.NullTime{}
	if expiresAt != nil {
		expires = sql.NullTime{Time: expiresAt.UTC(), Valid: true}
	}
	row, err := s.queries.CreateToken(ctx, queries.CreateTokenParams{
		Name:      name,
		User:      user,
		Hash:      HashToken(secret),
		Prefix:    secret[:12],
		Scope:     scope,
		Repos:     string(encodedRepos),
		CreatedAt: now(),
		ExpiresAt: expires,
	})
	if err != nil {
		return Token{}, err
	}
	return tokenFromRow(row)
}

func (s *Store) TokenBySecret(ctx context.Context, secret string) (Token, error) {
	row, err := s.queries.UseToken(ctx, queries.UseTokenParams{
		LastUsedAt: sql.NullTime{Time: now(), Valid: true},
		Hash:       HashToken(secret),
	})
	if err != nil {
		return Token{}, notFound(err)
	}
	return tokenFromRow(row)
}

func (s *Store) Tokens(ctx context.Context, user string) ([]Token, error) {
	rows, err := s.queries.ListTokens(ctx, user)
	if err != nil {
		return nil, err
	}
	tokens := []Token{}
	for _, row := range rows {
		token, err := tokenFromRow(row)
		if err != nil {
			return nil, err
		}
		tokens = append(tokens, token)
	}
	return tokens, nil
}

func (s *Store) TokenActive(ctx context.Context, id int64) (bool, error) {
	count, err := s.queries.TokenActive(ctx, queries.TokenActiveParams{
		ID:        id,
		ExpiresAt: sql.NullTime{Time: now(), Valid: true},
	})
	return count > 0, err
}

func (s *Store) DeleteToken(ctx context.Context, user string, id int64) error {
	return deleted(s.queries.DeleteToken(ctx, queries.DeleteTokenParams{User: user, ID: id}))
}

func (s *Store) CreateKey(ctx context.Context, key Key) (Key, error) {
	return s.queries.CreateKey(ctx, queries.CreateKeyParams{
		User:        key.User,
		Title:       key.Title,
		Agent:       key.Agent,
		PublicKey:   key.PublicKey,
		Fingerprint: key.Fingerprint,
		Signing:     key.Signing,
		CreatedAt:   now(),
	})
}

func (s *Store) Keys(ctx context.Context, user string) ([]Key, error) {
	var keys []Key
	var err error
	if user == "" {
		keys, err = s.queries.ListKeys(ctx)
	} else {
		keys, err = s.queries.ListUserKeys(ctx, user)
	}
	if keys == nil {
		keys = []Key{}
	}
	return keys, err
}

func (s *Store) DeleteKey(ctx context.Context, user string, id int64) error {
	return deleted(s.queries.DeleteKey(ctx, queries.DeleteKeyParams{User: user, ID: id}))
}

func IsUniqueViolation(err error) bool {
	return err != nil && strings.Contains(err.Error(), "UNIQUE constraint failed")
}
