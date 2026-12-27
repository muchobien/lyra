package server

import (
	"fmt"
	"net/http"
	"slices"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

type giteaPullsInput struct {
	RepoPath
	State string `query:"state" enum:"open,closed,all" default:"open"`
	Head  string `query:"head"`
	Page  int    `query:"page" minimum:"1" maximum:"1000000" default:"1"`
	Limit int    `query:"limit"`
}

type giteaStatusInput struct {
	RepoPath
	SHA string `path:"sha"`
}

type giteaRepo struct {
	FullName string `json:"full_name"`
}

type giteaBranch struct {
	Label string    `json:"label"`
	Ref   string    `json:"ref"`
	SHA   string    `json:"sha"`
	Repo  giteaRepo `json:"repo"`
}

type giteaPull struct {
	Number         int64       `json:"number"`
	Title          string      `json:"title"`
	Body           string      `json:"body"`
	State          string      `json:"state"`
	HTMLURL        string      `json:"html_url"`
	Draft          bool        `json:"draft"`
	Mergeable      bool        `json:"mergeable"`
	Merged         bool        `json:"merged"`
	MergedAt       *time.Time  `json:"merged_at"`
	MergeCommitSHA string      `json:"merge_commit_sha"`
	CreatedAt      time.Time   `json:"created_at"`
	UpdatedAt      time.Time   `json:"updated_at"`
	Head           giteaBranch `json:"head"`
	Base           giteaBranch `json:"base"`
}

type giteaStatus struct {
	Context   string `json:"context"`
	Status    string `json:"status"`
	TargetURL string `json:"target_url"`
}

type giteaCombinedStatus struct {
	SHA        string        `json:"sha"`
	State      string        `json:"state"`
	TotalCount int           `json:"total_count"`
	Statuses   []giteaStatus `json:"statuses"`
}

func giteaPullFrom(r *http.Request, repo string, pull store.Pull) giteaPull {
	state, named := pull.State, giteaRepo{FullName: repo}
	if state == stateMerged {
		state = stateClosed
	}
	return giteaPull{
		Number:         pull.Number,
		Title:          pull.Title,
		Body:           pull.Body,
		State:          state,
		HTMLURL:        fmt.Sprintf("%s/%s/pulls/%d", baseURL(r), repo, pull.Number),
		Mergeable:      !pull.Conflicted,
		Merged:         pull.State == stateMerged,
		MergedAt:       pull.MergedAt,
		MergeCommitSHA: pull.MergeSHA,
		CreatedAt:      pull.CreatedAt,
		UpdatedAt:      pull.UpdatedAt,
		Head:           giteaBranch{Label: pull.Head, Ref: pull.Head, SHA: pull.HeadSHA, Repo: named},
		Base:           giteaBranch{Label: pull.Base, Ref: pull.Base, SHA: pull.BaseSHA, Repo: named},
	}
}

func (s *Server) handleGiteaPulls(r *http.Request, input *giteaPullsInput) (*body[[]giteaPull], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	pulls, err := s.store.Pulls(r.Context(), repo.Name, stateAll)
	if err != nil {
		return nil, err
	}
	slices.SortStableFunc(pulls, func(left, right store.Pull) int {
		return right.UpdatedAt.Compare(left.UpdatedAt)
	})
	matching := []giteaPull{}
	for _, pull := range pulls {
		converted := giteaPullFrom(r, repo.Name, pull)
		wanted := input.State == stateAll || converted.State == input.State
		if wanted && (input.Head == "" || pull.Head == input.Head) {
			matching = append(matching, converted)
		}
	}
	limit := queryLimit(input.Limit, 50, 50)
	start := min((input.Page-1)*limit, len(matching))
	return reply(matching[start:min(start+limit, len(matching))])
}

func (s *Server) handleGiteaPull(r *http.Request, input *ItemPath) (*body[giteaPull], error) {
	repo, pull, err := s.lookupPull(r, *input)
	if err != nil {
		return nil, err
	}
	return reply(giteaPullFrom(r, repo.Name, pull))
}

func (s *Server) handleGiteaStatus(r *http.Request, input *giteaStatusInput) (*body[giteaCombinedStatus], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	checks, err := s.store.Checks(r.Context(), repo.Name, input.SHA)
	if err != nil {
		return nil, err
	}
	combined := giteaCombinedStatus{SHA: input.SHA, State: checks.State, Statuses: []giteaStatus{}}
	if len(checks.Jobs) == 0 {
		combined.State = "pending"
	}
	for _, job := range checks.Jobs {
		status := job.Status
		switch status {
		case "success", "failure", "skipped":
		case "cancelled":
			status = "failure"
		default:
			status = "pending"
		}
		combined.Statuses = append(combined.Statuses, giteaStatus{
			Context:   job.Workflow + " / " + job.Name,
			Status:    status,
			TargetURL: fmt.Sprintf("%s/%s/runs/%d", baseURL(r), repo.Name, job.Run),
		})
	}
	combined.TotalCount = len(combined.Statuses)
	return reply(combined)
}
