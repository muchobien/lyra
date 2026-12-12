package store

import (
	"context"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/store/queries"
)

type Promotion struct {
	ID         int64     `json:"id"`
	Repo       string    `json:"repo"`
	Pull       int64     `json:"pull" doc:"The Lyra pull request promoted; 0 for a branch."`
	Source     string    `json:"source" doc:"The Lyra branch promoted."`
	SourceSHA  string    `json:"source_sha"`
	Mode       string    `json:"mode" doc:"rebase, squash or branch."`
	Base       string    `json:"base" doc:"The GitHub branch the GitHub pull request targets."`
	BaseSHA    string    `json:"base_sha"`
	CommitSHA  string    `json:"commit_sha" doc:"The commit pushed to GitHub."`
	Target     string    `json:"target" doc:"The GitHub branch pushed."`
	Title      string    `json:"title"`
	Body       string    `json:"body"`
	Draft      bool      `json:"draft"`
	Labels     []string  `json:"labels" doc:"Labels added to the GitHub pull request."`
	Assignees  []string  `json:"assignees" doc:"Logins assigned to the GitHub pull request; @me is the token's user."`
	Reviewers  []string  `json:"reviewers" doc:"Logins asked to review the GitHub pull request."`
	Status     string    `json:"status" doc:"preview, prepared, pushed, opened, merged, closed or failed."`
	Error      string    `json:"error"`
	GitHubPull int64     `json:"github_pull"`
	GitHubURL  string    `json:"github_url"`
	Author     Actor     `json:"author"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type promotionEvent struct {
	CommitSHA  string `json:"commit_sha"`
	Error      string `json:"error,omitempty"`
	GitHubPull int64  `json:"github_pull,omitzero"`
	GitHubURL  string `json:"github_url,omitempty"`
	Promotion  int64  `json:"promotion"`
	Target     string `json:"target"`
}

func promotionFromRow(row queries.Promotion) Promotion {
	return Promotion{
		ID:         row.ID,
		Repo:       row.Repo,
		Pull:       row.Pull,
		Source:     row.Source,
		SourceSHA:  row.SourceSha,
		Mode:       row.Mode,
		Base:       row.Base,
		BaseSHA:    row.BaseSha,
		CommitSHA:  row.CommitSha,
		Target:     row.Target,
		Title:      row.Title,
		Body:       row.Body,
		Draft:      row.Draft,
		Labels:     logins(row.Labels),
		Assignees:  logins(row.Assignees),
		Reviewers:  logins(row.Reviewers),
		Status:     row.Status,
		Error:      row.Error,
		GitHubPull: row.GithubPull,
		GitHubURL:  row.GithubUrl,
		Author:     Actor{User: row.User, Via: row.Via, Agent: row.Agent, Session: row.Session},
		CreatedAt:  row.CreatedAt,
		UpdatedAt:  row.UpdatedAt,
	}
}

func logins(text string) []string {
	if text == "" {
		return []string{}
	}
	return strings.Split(text, "\n")
}

func (s *Store) CreatePromotion(ctx context.Context, actor Actor, promotion Promotion) (Promotion, error) {
	at := now()
	row, err := s.queries.CreatePromotion(ctx, queries.CreatePromotionParams{
		Repo:      promotion.Repo,
		Pull:      promotion.Pull,
		Source:    promotion.Source,
		SourceSha: promotion.SourceSHA,
		Mode:      promotion.Mode,
		Base:      promotion.Base,
		BaseSha:   promotion.BaseSHA,
		CommitSha: promotion.CommitSHA,
		Target:    promotion.Target,
		Title:     promotion.Title,
		Body:      promotion.Body,
		Draft:     promotion.Draft,
		Status:    promotion.Status,
		Labels:    strings.Join(promotion.Labels, "\n"),
		Assignees: strings.Join(promotion.Assignees, "\n"),
		Reviewers: strings.Join(promotion.Reviewers, "\n"),
		User:      actor.User,
		Via:       actor.Via,
		Agent:     actor.Agent,
		Session:   actor.Session,
		CreatedAt: at,
		UpdatedAt: at,
	})
	return promotionFromRow(row), err
}

func (s *Store) UpdatePromotion(
	ctx context.Context,
	actor Actor,
	promotion Promotion,
	action string,
) (Promotion, int64, error) {
	var saved Promotion
	var eventID int64
	err := s.inTx(ctx, func(q *queries.Queries) error {
		row, err := q.UpdatePromotion(ctx, queries.UpdatePromotionParams{
			Status:     promotion.Status,
			Error:      promotion.Error,
			GithubPull: promotion.GitHubPull,
			GithubUrl:  promotion.GitHubURL,
			UpdatedAt:  now(),
			ID:         promotion.ID,
		})
		if err != nil {
			return err
		}
		saved = promotionFromRow(row)
		eventID, err = addEvent(ctx, q, action, promotion.Repo, promotion.Pull, actor, promotionEvent{
			CommitSHA:  saved.CommitSHA,
			Error:      saved.Error,
			GitHubPull: saved.GitHubPull,
			GitHubURL:  saved.GitHubURL,
			Promotion:  saved.ID,
			Target:     saved.Target,
		})
		return err
	})
	return saved, eventID, err
}

func (s *Store) Promotion(ctx context.Context, repo string, id int64) (Promotion, error) {
	row, err := s.queries.GetPromotion(ctx, queries.GetPromotionParams{Repo: repo, ID: id})
	if err != nil {
		return Promotion{}, notFound(err)
	}
	return promotionFromRow(row), nil
}

func (s *Store) Promotions(ctx context.Context, repo string) ([]Promotion, error) {
	rows, err := s.queries.ListPromotions(ctx, repo)
	if err != nil {
		return nil, err
	}
	promotions := []Promotion{}
	for _, row := range rows {
		promotions = append(promotions, promotionFromRow(row))
	}
	return promotions, nil
}

func (s *Store) OpenedPromotions(ctx context.Context, repo string) ([]Promotion, error) {
	rows, err := s.queries.ListOpenedPromotions(ctx, repo)
	if err != nil {
		return nil, err
	}
	promotions := []Promotion{}
	for _, row := range rows {
		promotions = append(promotions, promotionFromRow(row))
	}
	return promotions, nil
}
