package cli

import (
	"errors"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) artifactCommentsCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "comments <id>",
		Short: "List an artifact's comments, oldest first",
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			return app.show(cmd)(app.client.api.ListArtifactComments(cmd.Context(), args[0]))
		},
	}
}

func (app *app) artifactCommentCommand() *cobra.Command {
	var version int64
	comment := &cobra.Command{
		Use:   "comment <id>",
		Short: "Comment on an artifact",
		Long: `Comment on an artifact, about its latest version or the one --version names. Comments are shown on
the artifact's page in Lyra, its lyra_url, and not on the published page. Deleting a version keeps its
comments; deleting the artifact deletes them.`,
		Args: ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			text, set, err := readText(cmd, "body")
			if err != nil {
				return err
			}
			if !set {
				return UsageError{errors.New("artifact comment needs --body or --body-file")}
			}
			request := lyraapi.ArtifactCommentRequest{Body: text}
			if cmd.Flags().Changed("version") {
				if version < 1 {
					return UsageError{errors.New("--version must be a version number")}
				}
				request.Version = &version
			}
			return app.show(cmd)(app.client.api.CommentArtifact(cmd.Context(), args[0], request))
		},
	}
	addTextFlags(comment, "body", "comment text in Markdown")
	comment.Flags().Int64Var(&version, "version", 0, "version it is about (default: the latest)")
	return comment
}
