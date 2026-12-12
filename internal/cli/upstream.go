package cli

import (
	"errors"
	"slices"
	"strings"
	"time"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) upstreamCommand() *cobra.Command {
	upstream := &cobra.Command{
		Use:   "upstream",
		Short: "Sync a repository from GitHub",
		Long: `Keep a repository in sync with a GitHub repository, its upstream. Sync fetches every
GitHub branch and tag into hidden refs/upstream/ refs, then moves the default branch and the
tracked branches. Agent branches are never touched; see docs/upstream.md.`,
	}
	upstream.AddCommand(app.repoScoped(
		app.upstreamSetCommand(),
		app.upstreamViewCommand(),
		app.upstreamSyncCommand(),
		app.upstreamTrackCommand(true),
		app.upstreamTrackCommand(false),
		app.upstreamDeleteCommand(),
	)...)
	return upstream
}

func (app *app) upstreamSetCommand() *cobra.Command {
	var tokenFile string
	var tracked []string
	var interval time.Duration
	var email string
	set := &cobra.Command{
		Use:   "set <url>",
		Short: "Set the GitHub repository this one syncs from (admin)",
		Long: `Set the GitHub repository this one syncs from, such as https://github.com/acme/api.
--token-file reads a GitHub token with read and write access to the repository's contents and
pull requests (- reads stdin); it's required the first time and kept when omitted later. The
token is stored encrypted and never returned. --track and --interval keep their current values
when omitted. --email sets the address promoted commits are authored and committed with; it
must be a verified email of the token's GitHub user, which the token needs Email addresses:
read (user:email on a classic token) to check. It defaults to the user's noreply address and
is kept when omitted; pass the noreply address to go back to it. Doesn't sync; run lyra
upstream sync.`,
		Args: ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			body := lyraapi.SetUpstreamRequest{Url: args[1]}
			current, _, err := decode[lyraapi.UpstreamView](app.client.api.GetUpstream(cmd.Context(), owner, repo))
			if err == nil {
				body.Tracked, body.SyncInterval = &current.Tracked, &current.SyncInterval
			}
			if cmd.Flags().Changed("track") {
				body.Tracked = &tracked
			}
			if cmd.Flags().Changed("interval") {
				minutes := int64(interval / time.Minute)
				body.SyncInterval = &minutes
			}
			if email != "" {
				body.Email = &email
			}
			if tokenFile != "" {
				token, err := readInput(cmd, tokenFile)
				if err != nil {
					return err
				}
				value := strings.TrimSpace(string(token))
				body.Token = &value
			}
			return app.show(cmd)(app.client.api.SetUpstream(cmd.Context(), owner, repo, body))
		},
	}
	flags := set.Flags()
	flags.StringVar(&tokenFile, "token-file", "", "file with the GitHub token, or - for stdin")
	flags.StringSliceVar(&tracked, "track", nil, "branches besides the default branch to keep in sync")
	flags.DurationVar(&interval, "interval", 0, "sync automatically this often, such as 15m (0: only on request)")
	flags.StringVar(&email, "email", "", "address promoted commits use, a verified email of the token's GitHub user")
	return set
}

func (app *app) upstreamViewCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "view",
		Short: "Show the upstream and how each tracked branch compares with GitHub",
		Long: `Show the upstream, the last sync and its error, and for the default branch and each
tracked branch: the Lyra and GitHub commits, ahead (commits only Lyra has) and behind.`,
		Args: ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.GetUpstream(cmd.Context(), owner, repo))
		},
	}
}

func (app *app) upstreamSyncCommand() *cobra.Command {
	var reset []string
	sync := &cobra.Command{
		Use:   "sync",
		Short: "Fetch from GitHub and move the tracked branches",
		Long: `Fetch every GitHub branch and tag into refs/upstream/, then for the default branch and
each tracked branch: create it when it's missing, fast-forward it, or follow a force-push when
the Lyra branch was at the previous GitHub commit. A branch with commits of its own is reported
as diverged and left alone, unless --reset names it (admin). Prints each branch's result.`,
		Args: ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			body := lyraapi.SyncUpstreamRequest{Reset: &reset}
			return app.show(cmd)(app.client.api.SyncUpstream(cmd.Context(), owner, repo, body))
		},
	}
	sync.Flags().StringSliceVar(&reset, "reset", nil, "tracked branches to move to GitHub's commit even when diverged")
	return sync
}

func (app *app) upstreamTrackCommand(track bool) *cobra.Command {
	use, short := "track <branch>", "Keep a GitHub branch in sync as a Lyra branch (admin)"
	if !track {
		use, short = "untrack <branch>", "Stop syncing a branch; the Lyra branch stays (admin)"
	}
	return &cobra.Command{
		Use:   use,
		Short: short,
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			owner, repo := splitRepo(args[0])
			current, _, err := decode[lyraapi.UpstreamView](app.client.api.GetUpstream(cmd.Context(), owner, repo))
			if err != nil {
				return err
			}
			tracked := slices.DeleteFunc(current.Tracked, func(branch string) bool { return branch == args[1] })
			if track {
				tracked = append(tracked, args[1])
			}
			body := lyraapi.SetUpstreamRequest{Url: current.Url, Tracked: &tracked, SyncInterval: &current.SyncInterval}
			return app.show(cmd)(app.client.api.SetUpstream(cmd.Context(), owner, repo, body))
		},
	}
}

func (app *app) upstreamDeleteCommand() *cobra.Command {
	var yes bool
	remove := &cobra.Command{
		Use:   "delete",
		Short: "Remove the upstream and the refs fetched from it (admin)",
		Args:  ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			if !yes {
				return UsageError{errors.New("upstream delete removes the GitHub token and refs/upstream/; pass --yes")}
			}
			owner, repo := splitRepo(args[0])
			return app.show(cmd)(app.client.api.DeleteUpstream(cmd.Context(), owner, repo))
		},
	}
	remove.Flags().BoolVarP(&yes, "yes", "y", false, "confirm")
	return remove
}
