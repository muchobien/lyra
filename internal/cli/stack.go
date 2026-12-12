package cli

import (
	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) stackCommand() *cobra.Command {
	stack := &cobra.Command{
		Use:   "stack",
		Short: "View and merge stacked pull requests",
		Long: `View and merge stacked pull requests.

A pull request whose base is another open pull request's head branch is stacked on it.
Open one with lyra pr create --base <branch>. Stacks are linear: a pull request can have
only one stacked on it, so build on the top of the stack. When a pull request in a stack merges, the
ones based on it are retargeted to its base, and their branches are left as they are.`,
	}
	stack.AddCommand(app.repoScoped(app.stackViewCommand(), app.stackMergeCommand())...)
	return stack
}

func (app *app) stackViewCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "view [<number> | <branch>]",
		Short: "List the pull requests stacked with a pull request",
		Long: `List the open pull requests in a pull request's stack as JSON, bottom first, each
after the one it's based on, with its checks, conflicts and the reasons it can't be merged
into its base now. Prints [] when the pull request isn't stacked.`,
		Args: MaximumArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			number, err := app.pullNumber(cmd, args)
			if err != nil {
				return err
			}
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.GetPullStack(cmd.Context(), owner, repo, number))
		},
	}
}

func (app *app) stackMergeCommand() *cobra.Command {
	var deleteBranch bool
	var head string
	merge := &cobra.Command{
		Use:   "merge [<number> | <branch>]",
		Short: "Merge a pull request and the ones it is stacked on",
		Long: `Merge a pull request and every pull request below it in its stack into the bottom
one's base, bottom first. Each one becomes its own squash commit signed by Lyra, as with
lyra pr merge --squash, and the base branch moves once, to the last of them.

Every pull request must pass the base branch's rules (approvals, checks, signatures). A
conflict or a block in any of them merges none and exits 1 with HTTP 409. Pull requests
stacked above the merged ones are retargeted to the base.`,
		Args: MaximumArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			number, err := app.pullNumber(cmd, args)
			if err != nil {
				return err
			}
			owner, repo := splitRepo(args[0])
			body := lyraapi.StackMergeRequest{HeadSha: &head, DeleteBranch: &deleteBranch}
			return app.show(cmd)(app.client.api.MergePullStack(cmd.Context(), owner, repo, number, body))
		},
	}
	flags := merge.Flags()
	flags.BoolVarP(&deleteBranch, "delete-branch", "d", false, "delete each merged head branch")
	flags.StringVar(&head, "match-head-commit", "", "merge only if the top head branch is at this commit")
	return merge
}
