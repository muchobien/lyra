package cli

import (
	"errors"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) promoteCommand() *cobra.Command {
	var request lyraapi.PromoteRequest
	var branch, base, mode, target, title, body, expect string
	var ready, dryRun bool
	var labels, assignees, reviewers []string
	promote := &cobra.Command{
		Use:   "promote [<number>]",
		Short: "Promote a pull request or branch to GitHub as a pull request (admin)",
		Long: `Promote a pull request, or a branch with --branch, to the repository's GitHub upstream.
The work is replayed onto GitHub's copy of its base (--mode rebase, the default), squashed into
one commit (--mode squash) or pushed as it is (--mode branch), pushed to the GitHub branch of
the same name (--target picks another) with a lease, and a GitHub pull request is opened, as a draft unless
--ready, or updated to the title, description and base when one is open. --label, --assignee
(@me for the token's GitHub user) and --reviewer add to the GitHub pull request. A pull request
based on another promoted branch is stacked: its GitHub pull request targets the GitHub branch
that one was promoted to.

--dry-run shows the commits that would be pushed and needs only read access. Without
--expect, the command first runs a dry run and promotes the commit it reports.`,
		Args: MaximumArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			if len(args) == 2 {
				number, err := parseNumber(args[1])
				if err != nil {
					return err
				}
				request.Pull = &number
			}
			if (request.Pull == nil) == (branch == "") {
				return UsageError{errors.New("pass a pull request number or --branch")}
			}
			optional := func(name, value string) *string {
				if cmd.Flags().Changed(name) {
					return &value
				}
				return nil
			}
			request.Branch, request.Base = optional("branch", branch), optional("base", base)
			request.Target, request.Title = optional("target", target), optional("title", title)
			request.Body = optional("body", body)
			if mode != "" {
				value := lyraapi.PromoteRequestMode(mode)
				request.Mode = &value
			}
			request.Ready, request.DryRun = &ready, &dryRun
			request.Labels, request.Assignees, request.Reviewers = &labels, &assignees, &reviewers
			if !dryRun && expect == "" {
				preview := request
				previewRun := true
				preview.DryRun = &previewRun
				response, err := app.client.api.Promote(cmd.Context(), owner, repo, preview)
				planned, _, err := decode[lyraapi.PromotionResult](response, err)
				if err != nil {
					return err
				}
				expect = planned.SourceSha
			}
			if expect != "" {
				request.Expect = &expect
			}
			return app.show(cmd)(app.client.api.Promote(cmd.Context(), owner, repo, request))
		},
	}
	flags := promote.Flags()
	flags.StringVar(&branch, "branch", "", "promote this branch instead of a pull request")
	flags.StringVar(&base, "base", "", "the Lyra branch the work is on (default: the pull request's base)")
	flags.StringVar(&mode, "mode", "", "rebase (default), squash or branch")
	flags.StringVar(&target, "target", "", "GitHub branch to push (default: the branch's name)")
	flags.StringVar(&title, "title", "", "GitHub pull request title")
	flags.StringVar(&body, "body", "", "GitHub pull request description")
	flags.StringVar(&expect, "expect", "", "the source commit you reviewed; refuses when the branch has moved")
	flags.BoolVar(&ready, "ready", false, "open the GitHub pull request ready for review")
	flags.StringArrayVarP(&labels, "label", "l", nil, "add this label to the GitHub pull request (repeatable)")
	flags.StringArrayVarP(&assignees, "assignee", "a", nil, "assign a GitHub login, or @me (repeatable)")
	flags.StringArrayVar(&reviewers, "reviewer", nil, "request a review from a GitHub login (repeatable)")
	flags.BoolVar(&dryRun, "dry-run", false, "show what would be pushed without pushing")
	return promote
}

func (app *app) promotionCommand() *cobra.Command {
	promotion := &cobra.Command{Use: "promotion", Short: "List, view and retry promotions to GitHub"}
	list := &cobra.Command{
		Use:   "list",
		Short: "List promotions, newest first",
		Args:  ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.ListPromotions(cmd.Context(), owner, repo))
		},
	}
	view := &cobra.Command{
		Use:   "view <id>",
		Short: "Show a promotion",
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			id, err := parseNumber(args[1])
			if err != nil {
				return err
			}
			return app.show(cmd)(app.client.api.GetPromotion(cmd.Context(), owner, repo, id))
		},
	}
	retry := &cobra.Command{
		Use:   "retry <id>",
		Short: "Push a failed promotion again and open its GitHub pull request (admin)",
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			id, err := parseNumber(args[1])
			if err != nil {
				return err
			}
			return app.show(cmd)(app.client.api.RetryPromotion(cmd.Context(), owner, repo, id))
		},
	}
	promotion.AddCommand(app.repoScoped(list, view, retry)...)
	return promotion
}
