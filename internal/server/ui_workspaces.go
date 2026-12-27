package server

import (
	"bytes"
	"errors"
	"net/http"
	"strings"

	"code.forgejo.org/forgejo/runner/v13/act/model"
	"github.com/alecthomas/chroma/v2"
	"github.com/alecthomas/chroma/v2/lexers"
	"github.com/alecthomas/chroma/v2/styles"
	"github.com/bluekeyes/go-gitdiff/gitdiff"
	"github.com/danielgtaylor/huma/v2"

	"github.com/muchobien/lyra/internal/repos"
	"github.com/muchobien/lyra/internal/store"
)

type renderedComment struct {
	store.Comment
	HTML string `json:"html"`
}

type renderedReview struct {
	store.Review
	HTML string `json:"html"`
}

type itemWorkspace struct {
	Item       store.Item           `json:"item"`
	Pull       *store.Pull          `json:"pull"`
	Chat       *store.Chat          `json:"chat" doc:"The chat working on the issue, or that opened the pull request."`
	HTML       string               `json:"html"`
	Comments   []renderedComment    `json:"comments"`
	Reviews    []renderedReview     `json:"reviews"`
	Merge      *mergePlan           `json:"merge"`
	MergeError string               `json:"merge_error"`
	Checks     *store.Checks        `json:"checks"`
	Stack      []stackPull          `json:"stack"`
	Commits    int                  `json:"commits" doc:"Commits the pull request adds, up to 250."`
	Files      int                  `json:"files" doc:"Files the pull request changes."`
	CanWrite   bool                 `json:"can_write"`
	IsAuthor   bool                 `json:"is_author"`
	StartOn    string               `json:"start_on" doc:"The one machine an issue is assigned to."`
	Agents     []store.MachineAgent `json:"agents" doc:"The agents the machine in start_on offers."`
	HasPasskey bool                 `json:"has_passkey" doc:"Whether the caller can sign a start request."`
}

type pullPatch struct {
	HeadSHA string     `json:"head_sha"`
	Files   []diffFile `json:"files"`
}

type compareWorkspace struct {
	BaseSHA   string         `json:"base_sha"`
	HeadSHA   string         `json:"head_sha"`
	MergeBase string         `json:"merge_base" doc:"Empty when the two refs share no history."`
	Commits   []repos.Commit `json:"commits" doc:"Commits on head that aren't on base, newest first, at most 250."`
	Files     []diffFile     `json:"files" doc:"Changes on head since the merge base, or since base without one."`
}

type commitWorkspace struct {
	Commit repos.Commit `json:"commit"`
	Checks store.Checks `json:"checks"`
	Files  []diffFile   `json:"files"`
}

func (itemWorkspace) TransformSchema(_ huma.Registry, schema *huma.Schema) *huma.Schema {
	for _, field := range []string{"pull", "merge", "checks", "chat"} {
		schema.Properties[field] = &huma.Schema{AnyOf: []*huma.Schema{
			schema.Properties[field], {Type: "null"},
		}}
	}
	return schema
}

type workflowWorkspace struct {
	Path     string                   `json:"path"`
	Name     string                   `json:"name"`
	Dispatch bool                     `json:"dispatch"`
	Inputs   map[string]workflowInput `json:"inputs"`
	Error    string                   `json:"error,omitempty"`
}

type workflowInput struct {
	Description string   `json:"description"`
	Required    bool     `json:"required"`
	Default     string   `json:"default"`
	Type        string   `json:"type"`
	Options     []string `json:"options"`
}

type markdownRequest struct {
	Body string `json:"body"`
}

type renderedMarkdown struct {
	HTML string `json:"html"`
}

func (s *Server) handleMarkdown(_ *http.Request, input *bodyInput[markdownRequest]) (*body[renderedMarkdown], error) {
	body := input.Body
	if err := checkText(nil, &body.Body); err != nil {
		return nil, err
	}
	return reply(renderedMarkdown{HTML: string(renderMarkdown(body.Body))})
}

func (s *Server) handleItemWorkspace(kind string) func(*http.Request, *ItemPath) (*body[itemWorkspace], error) {
	return func(r *http.Request, _ *ItemPath) (*body[itemWorkspace], error) {
		repo, item, err := s.uiItem(r, kind)
		if err != nil {
			return nil, err
		}
		comments, err := s.store.Comments(r.Context(), item)
		if err != nil {
			return nil, err
		}
		reviews := []store.Review{}
		chat, err := s.store.ItemChat(r.Context(), item)
		if err != nil {
			return nil, err
		}
		workspace := itemWorkspace{
			Item: item, HTML: string(renderMarkdown(item.Body)), Chat: chat,
			Comments: []renderedComment{}, Reviews: []renderedReview{}, Stack: []stackPull{},
			CanWrite: identityFrom(r).can(scopeWrite, repo.Name),
		}
		if kind == kindIssue {
			if workspace.StartOn, err = s.store.StartMachine(r.Context(), item); err != nil {
				return nil, err
			}
			if workspace.Agents, err = s.store.MachineAgents(r.Context(), workspace.StartOn); err != nil {
				return nil, err
			}
			passkeys, err := s.store.Passkeys(r.Context(), identityFrom(r).actor.User)
			if err != nil {
				return nil, err
			}
			workspace.HasPasskey = len(passkeys) > 0
		}
		if kind == kindPull {
			pull, err := s.store.Pull(r.Context(), repo.Name, item.Number)
			if err != nil {
				return nil, err
			}
			workspace.Pull = &pull
			workspace.IsAuthor = isAuthor(pull, identityFrom(r).actor)
			workspace.Merge, workspace.MergeError = s.mergeStatus(r.Context(), repo.Name, pull)
			checks, err := s.store.Checks(r.Context(), repo.Name, pull.HeadSHA)
			if err != nil {
				return nil, err
			}
			workspace.Checks = &checks
			if workspace.Stack, err = s.pullStack(r.Context(), repo.Name, pull); err != nil {
				return nil, err
			}
			base, head := s.pullRange(r.Context(), repo.Name, pull)
			commits, err := s.git.Log(r.Context(), s.repoDir(repo.Name), head, pullCommitLimit, base)
			if err != nil {
				return nil, err
			}
			files, err := s.git.DiffFiles(r.Context(), s.repoDir(repo.Name), base, head)
			if err != nil {
				return nil, err
			}
			workspace.Commits, workspace.Files = len(commits), len(files)
			if reviews, err = s.store.Reviews(r.Context(), item); err != nil {
				return nil, err
			}
			s.markOutdated(r.Context(), repo.Name, pull, comments)
			for index := range reviews {
				s.markOutdated(r.Context(), repo.Name, pull, reviews[index].Comments)
			}
		}
		for _, comment := range comments {
			workspace.Comments = append(workspace.Comments, renderedComment{
				Comment: comment, HTML: string(renderMarkdown(comment.Body)),
			})
		}
		for _, review := range reviews {
			workspace.Reviews = append(workspace.Reviews, renderedReview{
				Review: review, HTML: string(renderMarkdown(review.Body)),
			})
		}
		return reply(workspace)
	}
}

func highlightedDiff(files []*gitdiff.File, comments []store.Comment) []diffFile {
	view := diffView(files, comments)
	for fileIndex := range view {
		file := &view[fileIndex]
		lexer := lexers.Match(file.Path)
		if lexer == nil {
			lexer = lexers.Fallback
		}
		var oldSide, newSide []*diffLine
		for lineIndex := range file.Lines {
			line := &file.Lines[lineIndex]
			if line.Kind != "hunk" && line.Kind != lineAdd {
				oldSide = append(oldSide, line)
			}
			if line.Kind != "hunk" && line.Kind != lineDelete {
				newSide = append(newSide, line)
			}
			if line.Kind == "hunk" || lineIndex == len(file.Lines)-1 {
				highlightLines(lexer, oldSide)
				highlightLines(lexer, newSide)
				oldSide, newSide = nil, nil
			}
		}
	}
	return view
}

func highlightLines(lexer chroma.Lexer, lines []*diffLine) {
	if len(lines) == 0 {
		return
	}
	texts := make([]string, len(lines))
	for index, line := range lines {
		texts[index] = line.Text
	}
	iterator, err := chroma.Coalesce(lexer).Tokenise(nil, strings.Join(texts, "\n")+"\n")
	if err != nil {
		for _, line := range lines {
			line.HTML = string(preformatted(line.Text))
		}
		return
	}
	tokens := chroma.SplitTokensIntoLines(iterator.Tokens())
	for index, line := range lines {
		if index >= len(tokens) {
			line.HTML = string(preformatted(line.Text))
			continue
		}
		lineTokens := tokens[index]
		if last := len(lineTokens) - 1; last >= 0 {
			lineTokens[last].Value = strings.TrimSuffix(lineTokens[last].Value, "\n")
			if lineTokens[last].Value == "" {
				lineTokens = lineTokens[:last]
			}
		}
		var output strings.Builder
		if patchFormatter.Format(&output, styles.Get("github"), chroma.Literator(lineTokens...)) != nil {
			line.HTML = string(preformatted(line.Text))
			continue
		}
		line.HTML = output.String()
	}
}

func (s *Server) handlePullPatch(r *http.Request, input *ItemPath) (*body[pullPatch], error) {
	repo, pull, err := s.lookupPull(r, *input)
	if err != nil {
		return nil, err
	}
	comments, err := s.store.Comments(r.Context(), pull.Item)
	if err != nil {
		return nil, err
	}
	s.markOutdated(r.Context(), repo.Name, pull, comments)
	files, err := s.pullDiff(r.Context(), repo.Name, pull)
	if err != nil {
		return nil, err
	}
	return reply(pullPatch{HeadSHA: pull.HeadSHA, Files: highlightedDiff(files, comments)})
}

func (s *Server) handleCommitWorkspace(r *http.Request, input *commitInput) (*body[commitWorkspace], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	ctx := r.Context()
	dir := s.repoDir(repo.Name)
	commit, err := s.git.Commit(ctx, dir, input.Rev)
	if errors.Is(err, repos.ErrNotFound) {
		return nil, notFound("commit not found")
	}
	if err != nil {
		return nil, err
	}
	if err := s.verifySignatures(ctx, &commit.Signature); err != nil {
		return nil, err
	}
	patch, err := s.git.Patch(ctx, dir, commit.SHA)
	if err != nil {
		return nil, err
	}
	files, _, err := gitdiff.Parse(strings.NewReader(patch))
	if err != nil {
		return nil, err
	}
	checks, err := s.store.Checks(ctx, repo.Name, commit.SHA)
	if err != nil {
		return nil, err
	}
	return reply(commitWorkspace{Commit: commit, Checks: checks, Files: highlightedDiff(files, nil)})
}

func (s *Server) handleCompareWorkspace(r *http.Request, input *compareInput) (*body[compareWorkspace], error) {
	comparison, err := s.resolveCompare(r, input)
	if err != nil {
		return nil, err
	}
	view := compareWorkspace{BaseSHA: comparison.baseSHA, HeadSHA: comparison.headSHA, MergeBase: comparison.mergeBase}
	if view.Commits, err = s.commits(r.Context(), comparison.repo, view.HeadSHA, 250, view.BaseSHA); err != nil {
		return nil, err
	}
	patch, err := s.git.Diff(r.Context(), s.repoDir(comparison.repo), comparison.from, view.HeadSHA)
	if err != nil {
		return nil, err
	}
	files, _, err := gitdiff.Parse(strings.NewReader(patch))
	if err != nil {
		return nil, err
	}
	view.Files = highlightedDiff(files, nil)
	return reply(view)
}

func (s *Server) handleWorkflows(r *http.Request, input *sourceInput) (*body[[]workflowWorkspace], error) {
	repo, err := s.lookupRepo(r, scopeRead, input.fullName())
	if err != nil {
		return nil, err
	}
	ctx := r.Context()
	dir := s.repoDir(repo.Name)
	ref := input.Ref
	if ref == "" {
		ref = s.git.DefaultBranch(ctx, dir)
	}
	sha, err := s.git.ResolveCommit(ctx, dir, ref)
	if err != nil {
		branches, branchErr := s.git.Branches(ctx, dir)
		if branchErr != nil {
			return nil, branchErr
		}
		if len(branches) == 0 {
			return reply([]workflowWorkspace{})
		}
		return nil, notFound("unknown ref " + ref)
	}
	workflows := []workflowWorkspace{}
	for _, file := range workflowFiles(ctx, s.git, dir, sha) {
		view := workflowWorkspace{Path: file, Name: file, Inputs: map[string]workflowInput{}}
		content, err := s.git.Blob(ctx, dir, sha, file)
		if err != nil {
			return nil, err
		}
		workflow, err := model.ReadWorkflow(bytes.NewReader(content), false)
		if err != nil {
			view.Error = err.Error()
		} else {
			if workflow.Name != "" {
				view.Name = workflow.Name
			}
			if dispatch := workflow.WorkflowDispatchConfig(); dispatch != nil {
				view.Dispatch = true
				for name, input := range dispatch.Inputs {
					view.Inputs[name] = workflowInput{
						Description: input.Description, Required: input.Required, Default: input.Default,
						Type: input.Type, Options: input.Options,
					}
				}
			}
		}
		workflows = append(workflows, view)
	}
	return reply(workflows)
}
