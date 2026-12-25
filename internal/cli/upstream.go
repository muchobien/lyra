package cli

import (
	"errors"
	"time"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) upstreamCommand() *cobra.Command {
	upstream := &cobra.Command{
		Use:   "upstream",
		Short: "Mirror a public GitHub repository",
		Long: `Keep a repository as a read-only mirror of a public GitHub repository, its upstream. Sync
copies GitHub's default branch and every tag; see docs/upstream.md.`,
	}
	upstream.AddCommand(app.repoScoped(
		app.upstreamSetCommand(),
		app.upstreamViewCommand(),
		app.upstreamSyncCommand(),
		app.upstreamDeleteCommand(),
	)...)
	return upstream
}

func (app *app) upstreamSetCommand() *cobra.Command {
	var interval time.Duration
	set := &cobra.Command{
		Use:   "set <url>",
		Short: "Set the GitHub repository this one mirrors (admin)",
		Long: `Set the public GitHub repository this one mirrors, such as
https://github.com/actions/checkout. The repository then refuses pushes and merges. --interval
keeps its current value when omitted. Doesn't sync; run lyra upstream sync.`,
		Args: ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			body := lyraapi.SetUpstreamRequest{Url: args[1]}
			current, _, err := decode[lyraapi.Upstream](app.client.api.GetUpstream(cmd.Context(), owner, repo))
			if err == nil {
				body.SyncInterval = &current.SyncInterval
			}
			if cmd.Flags().Changed("interval") {
				minutes := int64(interval / time.Minute)
				body.SyncInterval = &minutes
			}
			return app.show(cmd)(app.client.api.SetUpstream(cmd.Context(), owner, repo, body))
		},
	}
	set.Flags().DurationVar(&interval, "interval", 0, "sync automatically this often, such as 24h (0: only on request)")
	return set
}

func (app *app) upstreamViewCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "view",
		Short: "Show the upstream, its last sync and the error it ended with",
		Args:  ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.GetUpstream(cmd.Context(), owner, repo))
		},
	}
}

func (app *app) upstreamSyncCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "sync",
		Short: "Copy GitHub's default branch and tags",
		Long: `Copy GitHub's default branch and every tag, moving the ones that changed there. Other
branches, and tags GitHub doesn't have, stay as they are. The first sync is refused when the
branch has commits GitHub doesn't. Prints the refs that moved.`,
		Args: ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.SyncUpstream(cmd.Context(), owner, repo))
		},
	}
}

func (app *app) upstreamDeleteCommand() *cobra.Command {
	var yes bool
	remove := &cobra.Command{
		Use:   "delete",
		Short: "Stop mirroring; branches and tags stay and pushes work again (admin)",
		Args:  ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			if !yes {
				return UsageError{errors.New("upstream delete stops the syncs and allows pushes; pass --yes")}
			}
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.DeleteUpstream(cmd.Context(), owner, repo))
		},
	}
	remove.Flags().BoolVarP(&yes, "yes", "y", false, "confirm")
	return remove
}
