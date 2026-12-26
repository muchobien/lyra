package server

import (
	"context"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"net/http"
	"path"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

const (
	eventBatch        = 100
	streamPoll        = time.Second
	streamKeepalive   = 25 * time.Second
	sinceOwnLastEvent = "mine"
)

type eventFilter struct {
	id          *identity
	repo        string
	item        int64
	actions     []string
	assignee    string
	excludeSelf bool
}

type assignment struct {
	Assignee  string   `json:"assignee"`
	Assignees []string `json:"assignees"`
}

func sameActor(first, second store.Actor) bool {
	if first.Session != "" || second.Session != "" {
		return first.User == second.User && first.Agent == second.Agent && first.Session == second.Session
	}
	return first.User == second.User && first.Via == second.Via && first.Agent == second.Agent
}

type listEventsInput struct {
	Repo  string `query:"repo"`
	Limit int    `query:"limit" doc:"1 to 1000; defaults to 50."`
}

type eventStreamInput struct {
	Repo        string   `query:"repo"`
	Item        int64    `query:"item" doc:"One issue or pull request number; needs repo."`
	Action      []string `query:"action,explode" doc:"Glob patterns, such as push or repo.*"`
	Assignee    string   `query:"assignee" doc:"Only assignments to this name, me, @owner or @machine, or on opening."`
	ExcludeSelf bool     `query:"exclude_self" doc:"Leave out the caller's own events."`
	Since       string   `query:"since" doc:"An event id to start after, or mine with item: see lyra pr wait."`
	LastEventID string   `header:"Last-Event-ID" doc:"Resume after this event."`
}

func (s *Server) handleListEvents(r *http.Request, input *listEventsInput) (*body[[]store.Event], error) {
	if !identityFrom(r).can(scopeRead, input.Repo) {
		return nil, forbidden("token lacks read access")
	}
	events, err := s.store.Events(r.Context(), input.Repo, queryLimit(input.Limit, 50, 1000))
	if err != nil {
		return nil, err
	}
	return reply(events)
}

func parseEventFilter(r *http.Request, input *eventStreamInput) (eventFilter, error) {
	filter := eventFilter{
		id:          identityFrom(r),
		repo:        input.Repo,
		item:        input.Item,
		actions:     input.Action,
		assignee:    input.Assignee,
		excludeSelf: input.ExcludeSelf,
	}
	if filter.repo != "" && !filter.id.can(scopeRead, filter.repo) {
		return filter, forbidden("token lacks read access to " + filter.repo)
	}
	for _, pattern := range filter.actions {
		if _, err := path.Match(pattern, ""); err != nil {
			return filter, badRequest("invalid action pattern " + pattern)
		}
	}
	if filter.item < 0 || (filter.item > 0 && filter.repo == "") {
		return filter, badRequest("item must be an issue or pull request number, with repo")
	}
	if filter.assignee == "me" {
		filter.assignee = "@me"
	}
	assignees, err := filter.id.resolve([]string{filter.assignee})
	if err != nil {
		return filter, err
	}
	filter.assignee = assignees[0]
	return filter, nil
}

func (filter eventFilter) assigns(event store.Event) bool {
	var data assignment
	if json.Unmarshal(event.Data, &data) != nil {
		return false
	}
	if strings.HasSuffix(event.Action, ".opened") {
		return slices.Contains(data.Assignees, filter.assignee)
	}
	return strings.HasSuffix(event.Action, ".assigned") && data.Assignee == filter.assignee
}

func (filter eventFilter) matches(event store.Event) bool {
	if !filter.id.can(scopeRead, event.Repo) {
		return false
	}
	if filter.repo != "" && event.Repo != filter.repo {
		return false
	}
	if filter.item != 0 && event.Item != filter.item {
		return false
	}
	if filter.excludeSelf && sameActor(event.Actor, filter.id.actor) {
		return false
	}
	if filter.assignee != "" && !filter.assigns(event) {
		return false
	}
	return len(filter.actions) == 0 || slices.ContainsFunc(filter.actions, func(pattern string) bool {
		matched, _ := path.Match(pattern, event.Action)
		return matched
	})
}

func (s *Server) ownCursor(ctx context.Context, filter eventFilter, latest int64) (int64, error) {
	if filter.item == 0 {
		return 0, badRequest("since=mine needs repo and item")
	}
	cursor := latest
	events, err := s.store.ItemEvents(ctx, filter.repo, filter.item)
	if err != nil {
		return 0, err
	}
	for _, event := range events {
		if sameActor(event.Actor, filter.id.actor) {
			cursor = event.ID
		}
	}
	cursors, err := s.store.WaitCursors(ctx, filter.repo, filter.item)
	if err != nil {
		return 0, err
	}
	for _, delivered := range cursors {
		if sameActor(delivered.Actor, filter.id.actor) {
			cursor = max(cursor, delivered.EventID)
		}
	}
	return cursor, nil
}

func (s *Server) streamStart(r *http.Request, filter eventFilter, input *eventStreamInput) (int64, error) {
	start := input.LastEventID
	if start == "" {
		start = input.Since
	}
	latest, err := s.store.LatestEventID(r.Context())
	if err != nil {
		return 0, err
	}
	switch start {
	case "":
		return latest, nil
	case sinceOwnLastEvent:
		return s.ownCursor(r.Context(), filter, latest)
	}
	cursor, err := strconv.ParseInt(start, 10, 64)
	if err != nil || cursor < 0 {
		return 0, badRequest("invalid event id " + start)
	}
	return cursor, nil
}

func writeEvents(w http.ResponseWriter, filter eventFilter, events []store.Event) (int64, error) {
	var delivered int64
	for _, event := range events {
		if !filter.matches(event) {
			continue
		}
		encoded, err := json.Marshal(event)
		if err != nil {
			return delivered, err
		}
		fmt.Fprintf(w, "id: %d\nevent: %s\ndata: %s\n\n", event.ID, event.Action, encoded)
		delivered = event.ID
	}
	return delivered, nil
}

func (s *Server) tokenStillActive(ctx context.Context, id *identity) bool {
	if id.tokenID == 0 {
		return true
	}
	active, err := s.store.TokenActive(ctx, id.tokenID)
	return err == nil && active
}

func (s *Server) streamEvents(w http.ResponseWriter, r *http.Request, filter eventFilter, cursor int64) error {
	ctx := r.Context()
	controller := http.NewResponseController(w)
	poll := time.NewTicker(streamPoll)
	defer poll.Stop()
	keepalive := time.NewTicker(streamKeepalive)
	defer keepalive.Stop()
	for {
		changed := s.store.Changed()
		events, err := s.store.EventsAfter(ctx, cursor, eventBatch)
		if err != nil {
			return err
		}
		delivered, err := writeEvents(w, filter, events)
		if err != nil {
			return err
		}
		if len(events) > 0 {
			cursor = events[len(events)-1].ID
			if controller.Flush() != nil {
				return nil
			}
		}
		if delivered != 0 && filter.item != 0 {
			saved := context.WithoutCancel(ctx)
			if err := s.store.SetWaitCursor(saved, filter.repo, filter.item, filter.id.actor, delivered); err != nil {
				return err
			}
		}
		if len(events) == eventBatch {
			continue
		}
		select {
		case <-ctx.Done():
			return nil
		case <-changed:
		case <-poll.C:
		case <-keepalive.C:
			if !s.tokenStillActive(ctx, filter.id) {
				return nil
			}
			fmt.Fprintf(w, ": keepalive\nid: %d\n\n", cursor)
			if controller.Flush() != nil {
				return nil
			}
		}
	}
}

func (s *Server) handleEventStream(w http.ResponseWriter, r *http.Request, input *eventStreamInput) error {
	filter, err := parseEventFilter(r, input)
	if err != nil {
		return err
	}
	cursor, err := s.streamStart(r, filter, input)
	if err != nil {
		return err
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.WriteHeader(http.StatusOK)
	fmt.Fprintf(w, "id: %d\n\n", cursor)
	if http.NewResponseController(w).Flush() != nil {
		return nil
	}
	if err := s.streamEvents(w, r, filter, cursor); err != nil && r.Context().Err() == nil {
		slog.Error("event stream", "err", err)
	}
	return nil
}
