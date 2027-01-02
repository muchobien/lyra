package cli

import (
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

func (app *app) artifactDataCommand() *cobra.Command {
	data := &cobra.Command{
		Use:   "data",
		Short: "Read and write the documents in an artifact's database",
		Long: `Read and write the documents in an artifact's database. A document is a JSON object, named by its
collection and its id: up to 128 letters, digits, - and _ each.

Turn the database on with --database in lyra artifact publish or lyra artifact edit.`,
	}
	data.AddCommand(
		app.artifactDataListCommand(),
		app.artifactDataGetCommand(),
		app.artifactDataSetCommand(),
		app.artifactDataDeleteCommand(),
	)
	return data
}

func (app *app) artifactDataListCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "list <artifact> [collection]",
		Short: "List documents with their data, by collection and id",
		Args:  cobra.MatchAll(MinimumArgs(1), MaximumArgs(2)),
		RunE: func(cmd *cobra.Command, args []string) error {
			var params lyraapi.ListArtifactDocumentsParams
			if len(args) == 2 {
				params.Collection = &args[1]
			}
			return app.show(cmd)(app.client.api.ListArtifactDocuments(cmd.Context(), args[0], &params))
		},
	}
}

func (app *app) artifactDataGetCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "get <artifact> <collection> <document>",
		Short: "Show a document",
		Args:  ExactArgs(3),
		RunE: func(cmd *cobra.Command, args []string) error {
			return app.show(cmd)(app.client.api.GetArtifactDocument(cmd.Context(), args[0], args[1], args[2]))
		},
	}
}

func (app *app) artifactDataSetCommand() *cobra.Command {
	var merge bool
	var revision int64
	set := &cobra.Command{
		Use:   "set <artifact> <collection> <document>",
		Short: "Write a document from --body or stdin",
		Long: `Write a document from --body or stdin, which hold a JSON object. It replaces the document, or creates
it. With --merge, the document must exist, and keeps the top-level fields that the object doesn't name.

With --revision, the write is refused when someone else wrote the document after you read it.`,
		Args: ExactArgs(3),
		RunE: func(cmd *cobra.Command, args []string) error {
			value, err := readValue(cmd)
			if err != nil {
				return err
			}
			var fields map[string]jsontext.Value
			if err := json.Unmarshal([]byte(value), &fields); err != nil {
				return UsageError{fmt.Errorf("the document must be a JSON object: %w", err)}
			}
			if fields == nil {
				return UsageError{errors.New("the document must be a JSON object, not null")}
			}
			request := lyraapi.DocumentRequest{Data: map[string]any{}}
			for name, field := range fields {
				request.Data[name] = field
			}
			if cmd.Flags().Changed("revision") {
				request.Revision = &revision
			}
			if merge {
				return app.show(cmd)(
					app.client.api.UpdateArtifactDocument(cmd.Context(), args[0], args[1], args[2], request),
				)
			}
			return app.show(cmd)(app.client.api.SetArtifactDocument(cmd.Context(), args[0], args[1], args[2], request))
		},
	}
	set.Flags().StringP("body", "b", "", "the JSON object (default: read from stdin)")
	set.Flags().BoolVar(&merge, "merge", false, "keep the fields the object doesn't name")
	set.Flags().Int64Var(&revision, "revision", 0, "write only over this revision; 0 only creates")
	return set
}

func (app *app) artifactDataDeleteCommand() *cobra.Command {
	var revision int64
	remove := &cobra.Command{
		Use:   "delete <artifact> <collection> <document>",
		Short: "Delete a document",
		Args:  ExactArgs(3),
		RunE: func(cmd *cobra.Command, args []string) error {
			var params lyraapi.DeleteArtifactDocumentParams
			if cmd.Flags().Changed("revision") {
				params.Revision = &revision
			}
			return app.show(cmd)(
				app.client.api.DeleteArtifactDocument(cmd.Context(), args[0], args[1], args[2], &params),
			)
		},
	}
	remove.Flags().Int64Var(&revision, "revision", 0, "delete only this revision")
	return remove
}
