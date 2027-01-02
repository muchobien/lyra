package server

import (
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json/v2"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/SherClockHolmes/webpush-go"

	"github.com/muchobien/lyra/internal/store"
)

const (
	pushAssigned = "assigned"
	pushStale    = "stale"
	pushFinished = "finished"
	pushPasskey  = "passkey"
	pushReview   = "review"
	pushArtifact = "artifact"

	pushSettle   = 3 * time.Second
	pushMaxAge   = time.Hour
	pushTTL      = 24 * time.Hour
	pushTimeout  = 10 * time.Second
	pushContact  = "https://github.com/muchobien/lyra"
	pushAttempts = 4
)

var errPushGone = errors.New("the push service no longer knows this device; turn notifications on again there")

type pushKeys struct {
	public  string
	private string
}

type notification struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	URL   string `json:"url"`
	Tag   string `json:"tag"`
}

type pushRefused struct {
	status int
	reason string
}

func (failure pushRefused) Error() string {
	return strings.TrimSpace(fmt.Sprintf("the push service answered HTTP %d %s", failure.status, failure.reason))
}

func (failure pushRefused) temporary() bool {
	return failure.status == http.StatusTooManyRequests || failure.status >= http.StatusInternalServerError
}

func (s *Server) loadPushKey(ctx context.Context) (pushKeys, error) {
	state, err := s.store.PushState(ctx)
	if err != nil {
		return pushKeys{}, err
	}
	private, err := s.openSecret(state.PrivateKey)
	if err != nil {
		return pushKeys{}, conflict("the push key was encrypted with another secrets key; " +
			"start Lyra with that one, or remove every device and restart it")
	}
	return pushKeys{public: state.PublicKey, private: string(private)}, nil
}

func (s *Server) ensurePushKey(ctx context.Context) error {
	state, err := s.store.PushState(ctx)
	if err != nil && !errors.Is(err, store.ErrNotFound) {
		return err
	}
	if err == nil {
		if _, err := s.openSecret(state.PrivateKey); err == nil {
			return nil
		}
		devices, err := s.store.PushDevices(ctx)
		if err != nil {
			return err
		}
		if len(devices) > 0 {
			slog.Warn("notifications are off: the push key was encrypted with another secrets key")
			return nil
		}
	}
	private, public, err := webpush.GenerateVAPIDKeys()
	if err != nil {
		return err
	}
	sealed, err := s.sealSecret([]byte(private))
	if err != nil {
		return err
	}
	return s.store.SetPushKey(ctx, public, sealed)
}

func (s *Server) sendPush(ctx context.Context, key pushKeys, device store.PushDevice, message notification) error {
	encoded, err := json.Marshal(message)
	if err != nil {
		return err
	}
	topic := sha256.Sum256([]byte(message.Tag))
	response, err := webpush.SendNotificationWithContext(ctx, encoded, &webpush.Subscription{
		Endpoint: device.Endpoint,
		Keys:     webpush.Keys{Auth: device.Auth, P256dh: device.P256dh},
	}, &webpush.Options{
		HTTPClient: &http.Client{
			Timeout: pushTimeout,
			CheckRedirect: func(*http.Request, []*http.Request) error {
				return http.ErrUseLastResponse
			},
		},
		Subscriber:      pushContact,
		Topic:           base64.RawURLEncoding.EncodeToString(topic[:24]),
		TTL:             int(pushTTL / time.Second),
		Urgency:         webpush.UrgencyHigh,
		VAPIDPublicKey:  key.public,
		VAPIDPrivateKey: key.private,
	})
	if failure, ok := errors.AsType[*url.Error](err); ok {
		return fmt.Errorf("the push service can't be reached: %w", failure.Err)
	}
	if err != nil {
		return err
	}
	defer response.Body.Close()
	if response.StatusCode == http.StatusNotFound || response.StatusCode == http.StatusGone {
		return errPushGone
	}
	if response.StatusCode < 200 || response.StatusCode > 299 {
		reason, _ := io.ReadAll(io.LimitReader(response.Body, 200))
		return pushRefused{status: response.StatusCode, reason: string(reason)}
	}
	return nil
}

func (s *Server) push(ctx context.Context, key pushKeys, device store.PushDevice, message notification) error {
	err := s.sendPush(ctx, key, device, message)
	if err == nil {
		return s.store.PushDeviceSent(ctx, device.ID)
	}
	if ctx.Err() != nil {
		return err
	}
	return errors.Join(err, s.store.PushDeviceFailed(ctx, device.ID, err.Error()))
}

func (s *Server) pushWithRetries(ctx context.Context, key pushKeys, device store.PushDevice, message notification) {
	delay := time.Second
	for attempt := range pushAttempts {
		err := s.push(ctx, key, device, message)
		if err == nil || ctx.Err() != nil {
			return
		}
		refused, answered := errors.AsType[pushRefused](err)
		if attempt == pushAttempts-1 || (answered && !refused.temporary()) {
			slog.Error("notification", "device", device.Name, "error", err)
			if errors.Is(err, errPushGone) {
				if err := s.store.DeletePushDevice(ctx, device.User, device.ID); err != nil {
					slog.Error("remove device", "device", device.Name, "error", err)
				}
			}
			return
		}
		select {
		case <-ctx.Done():
			return
		case <-time.After(delay):
		}
		delay *= 3
	}
}

func onMachine(title, machine string) string {
	if machine == "" {
		return title
	}
	return title + " on " + machine
}

func (s *Server) assignedTitle(event store.Event, item store.Item) string {
	var data assignment
	if json.Unmarshal(event.Data, &data) != nil {
		return ""
	}
	if data.Assignee != "" {
		data.Assignees = []string{data.Assignee}
	}
	assignees := slices.DeleteFunc(data.Assignees, func(name string) bool {
		return !slices.Contains(item.Assignees, name)
	})
	if len(assignees) == 0 || item.State != "open" {
		return ""
	}
	if item.Claim != nil && item.Claim.State == claimStale {
		return ""
	}
	if item.Claim != nil {
		return onMachine("Started", item.Claim.Holder.Machine)
	}
	return "New task for " + strings.Join(assignees, ", ")
}

func artifactNotification(event store.Event) (notification, error) {
	var data struct {
		Artifact string `json:"artifact"`
		Machine  string `json:"machine"`
		Title    string `json:"title"`
	}
	if err := json.Unmarshal(event.Data, &data); err != nil {
		return notification{}, err
	}
	title := map[string]string{
		"artifact.published":      "New version from " + event.Actor.Machine,
		"artifact.commented":      "Reply from " + event.Actor.Machine,
		"artifact.message_failed": "Couldn't send a comment to " + data.Machine,
	}[event.Action]
	return notification{
		Title: title, Body: data.Title, URL: "/artifacts/" + data.Artifact, Tag: "artifact " + data.Artifact,
	}, nil
}

func (s *Server) notificationFor(ctx context.Context, event store.Event) (string, notification, error) {
	kind := map[string]string{
		"issue.opened":        pushAssigned,
		"issue.assigned":      pushAssigned,
		"issue.claim_expired": pushStale,
		"issue.start_failed":  pushStale,
		"issue.closed":        pushFinished,
		passkeyAdded:          pushPasskey,
		reviewFailed:          pushReview,

		"artifact.published":      pushArtifact,
		"artifact.commented":      pushArtifact,
		"artifact.message_failed": pushArtifact,
	}[event.Action]
	if kind == "" || time.Since(event.At) > pushMaxAge {
		return "", notification{}, nil
	}
	if kind == pushPasskey {
		return kind, notification{
			Title: "Passkey added",
			Body:  "If it wasn't you, remove it in Settings",
			URL:   "/settings?section=passkeys",
			Tag:   pushPasskey,
		}, nil
	}
	if kind == pushArtifact {
		message, err := artifactNotification(event)
		return kind, message, err
	}
	if kind == pushReview {
		pull, err := s.store.Item(ctx, kindPull, event.Repo, event.Item)
		if errors.Is(err, store.ErrNotFound) || err == nil && pull.Message == nil {
			return "", notification{}, nil
		}
		return kind, notification{
			Title: "Couldn't send a review to " + pull.Author.Machine,
			Body:  pull.Title,
			URL:   fmt.Sprintf("/%s/pulls/%d", event.Repo, event.Item),
			Tag:   fmt.Sprintf("%s#%d", event.Repo, event.Item),
		}, err
	}
	if kind == pushAssigned {
		select {
		case <-ctx.Done():
			return "", notification{}, ctx.Err()
		case <-time.After(time.Until(event.At.Add(pushSettle))):
		}
	}
	item, err := s.store.Item(ctx, "issue", event.Repo, event.Item)
	if errors.Is(err, store.ErrNotFound) {
		return "", notification{}, nil
	}
	if err != nil {
		return "", notification{}, err
	}
	title := ""
	switch kind {
	case pushAssigned:
		title = s.assignedTitle(event, item)
	case pushStale:
		if item.Claim != nil && item.Claim.State == claimStale {
			title = onMachine("Task stopped", item.Claim.Holder.Machine)
		}
		if item.Start != nil && item.Start.Reason != "" {
			title = onMachine("Couldn't start", item.Start.Machine)
		}
	case pushFinished:
		if event.Actor.Agent != "" && item.State == "closed" {
			title = onMachine("Task finished", event.Actor.Machine)
		}
	}
	if title == "" {
		return "", notification{}, nil
	}
	return kind, notification{
		Title: title,
		Body:  item.Title,
		URL:   fmt.Sprintf("/%s/issues/%d", event.Repo, event.Item),
		Tag:   fmt.Sprintf("%s#%d", event.Repo, event.Item),
	}, nil
}

func (s *Server) notifyEvent(ctx context.Context, event store.Event, devices []store.PushDevice) error {
	senders := []string{}
	if strings.HasPrefix(event.Action, "artifact.") {
		var err error
		if senders, err = s.store.ArtifactSenders(ctx, event); err != nil {
			return err
		}
	}
	wanted := slices.DeleteFunc(slices.Clone(devices), func(device store.PushDevice) bool {
		if strings.HasPrefix(event.Action, "artifact.") {
			return !slices.Contains(senders, device.User)
		}
		if event.Action == passkeyAdded || event.Action == reviewFailed {
			return device.User != event.Actor.User
		}
		owner, _, _ := strings.Cut(event.Repo, "/")
		return !slices.Contains(device.Repos, event.Repo) && !slices.Contains(device.Repos, owner+"/*")
	})
	if len(wanted) == 0 {
		return nil
	}
	kind, message, err := s.notificationFor(ctx, event)
	if err != nil || kind == "" {
		return err
	}
	key, err := s.loadPushKey(ctx)
	if err != nil {
		return err
	}
	var sending sync.WaitGroup
	for _, device := range wanted {
		always := kind == pushPasskey || kind == pushReview || kind == pushArtifact
		if always || slices.Contains(device.Events, kind) {
			sending.Go(func() { s.pushWithRetries(ctx, key, device, message) })
		}
	}
	sending.Wait()
	return ctx.Err()
}

func (s *Server) notifyPending(ctx context.Context) error {
	state, err := s.store.PushState(ctx)
	if err != nil {
		return err
	}
	for {
		events, err := s.store.EventsAfter(ctx, state.EventID, eventBatch)
		if err != nil || len(events) == 0 {
			return err
		}
		for _, event := range events {
			devices, err := s.store.PushDevices(ctx)
			if err != nil {
				return err
			}
			if err := s.notifyEvent(ctx, event, devices); err != nil {
				return err
			}
			state.EventID = event.ID
			if err := s.store.SetPushEvent(ctx, event.ID); err != nil {
				return err
			}
		}
	}
}

func (s *Server) notifyDevices(ctx context.Context) {
	poll := time.NewTicker(streamPoll)
	defer poll.Stop()
	lastProblem := ""
	for {
		changed := s.store.Changed()
		if !s.readOnly.Load() {
			problem := ""
			if err := s.notifyPending(ctx); err != nil && ctx.Err() == nil {
				problem = err.Error()
			}
			if problem != "" && problem != lastProblem {
				slog.Error("notifications", "error", problem)
			}
			lastProblem = problem
		}
		select {
		case <-ctx.Done():
			return
		case <-changed:
		case <-poll.C:
		}
	}
}
