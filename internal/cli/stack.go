package cli

import (
	"github.com/spf13/cobra"
)

func (app *app) stackCommand() *cobra.Command {
	stack := &cobra.Command{
		Use:   "stack",
		Short: "View and merge stacked pull requests",
		Long: `View and merge stacked pull requests.

A pull request whose base is another open pull request's head branch is stacked on it.
Open one with lyra pr create --base <branch>. When a pull request in a stack merges, the
ones based on it are retargeted to its base, and their branches are left as they are.`,
	}
	stack.AddCommand(app.repoScoped(app.stackViewCommand())...)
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
