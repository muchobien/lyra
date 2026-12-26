package cli

import (
	"errors"
	"time"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) issueClaimCommand() *cobra.Command {
	var renew bool
	var start int64
	var state, note string
	var ttl time.Duration
	claim := &cobra.Command{
		Use:   "claim <number>",
		Short: "Claim an issue to work on it, or renew the claim",
		Long: `Claim an open issue, so nobody else starts it. It exits 1 while anyone holds a claim on it,
you included.

A claim is held by your login and machine (LYRA_MACHINE). It becomes stale when it isn't
renewed within --ttl, and a stale claim can be taken over. Renew it with --renew, which
also changes its --state and --note, and brings back your own stale claim. Closing the
issue releases it; lyra issue release does so earlier.

--start claims the issue for a start request a person made in the web UI, whose id is in the
issue's start field. It exits 1 unless that request is still waiting and is for your machine,
and only one claim can use it.`,
		Args: ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			number, err := parseNumber(args[1])
			if err != nil {
				return err
			}
			flags := cmd.Flags()
			seconds := int64(ttl / time.Second)
			if flags.Changed("ttl") && (seconds < 1 || ttl%time.Second != 0) {
				return UsageError{errors.New("--ttl must be whole seconds, such as 90s or 15m")}
			}
			owner, repo := splitRepo(args[0])
			if !renew {
				claimState := lyraapi.ClaimRequestState(state)
				body := lyraapi.ClaimRequest{State: &claimState, Note: &note}
				if flags.Changed("ttl") {
					body.Ttl = &seconds
				}
				if flags.Changed("start") {
					body.Start = &start
				}
				return app.show(cmd)(app.client.api.ClaimIssue(cmd.Context(), owner, repo, number, body))
			}
			body := lyraapi.RenewClaimRequest{}
			if flags.Changed("state") {
				claimState := lyraapi.RenewClaimRequestState(state)
				body.State = &claimState
			}
			if flags.Changed("note") {
				body.Note = &note
			}
			if flags.Changed("ttl") {
				body.Ttl = &seconds
			}
			return app.show(cmd)(app.client.api.RenewClaim(cmd.Context(), owner, repo, number, body))
		},
	}
	flags := claim.Flags()
	flags.BoolVar(&renew, "renew", false, "renew the claim you hold; what you don't set stays")
	flags.Int64Var(&start, "start", 0, "the start request this claim answers")
	claim.MarkFlagsMutuallyExclusive("renew", "start")
	flags.StringVar(&state, "state", "running", "running, or waiting for a person")
	flags.StringVar(&note, "note", "", "what it is doing or waiting for")
	flags.DurationVar(&ttl, "ttl", 15*time.Minute, "how long until the claim is stale, up to 24h")
	return claim
}

func (app *app) issueReleaseCommand() *cobra.Command {
	var force bool
	var reason string
	release := &cobra.Command{
		Use:   "release <number>",
		Short: "Release the claim on an issue",
		Long: `Release the claim on an issue, so anyone can claim it.

With --reason, the issue shows that the work couldn't start and why, and the event is
issue.start_failed instead of issue.released.`,
		Args: ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			number, err := parseNumber(args[1])
			if err != nil {
				return err
			}
			owner, repo := splitRepo(args[0])
			params := lyraapi.ReleaseClaimParams{Force: &force, Reason: &reason}
			return app.show(cmd)(app.client.api.ReleaseClaim(cmd.Context(), owner, repo, number, &params))
		},
	}
	release.Flags().BoolVar(&force, "force", false, "release a claim another machine holds")
	release.Flags().StringVar(&reason, "reason", "", "why the work couldn't start")
	return release
}
