package cli

import (
	"archive/tar"
	"compress/gzip"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
)

type artifactPublishOptions struct {
	id          string
	repo        string
	pull        int64
	name        string
	title       string
	description string
	note        string
	commit      string
}

func (app *app) artifactCommand() *cobra.Command {
	artifact := &cobra.Command{Use: "artifact", Short: "Publish and manage HTML artifacts"}
	artifact.AddCommand(
		app.artifactPublishCommand(),
		app.artifactListCommand(),
		app.artifactViewCommand(),
		app.artifactEditCommand(),
		app.artifactDeleteCommand(),
	)
	return artifact
}

func (app *app) artifactPublishCommand() *cobra.Command {
	var options artifactPublishOptions
	publish := &cobra.Command{
		Use:   "publish <file.html|directory>",
		Short: "Publish a page as an artifact, or as a new version of one",
		Long: `Publish an HTML file, or a directory with index.html at its root, as an artifact. Hidden files,
node_modules and symbolic links are left out of a directory.

An artifact belongs to no repository unless --repo or --pr is given. With --pr, --name
identifies it: publishing the same name on the same pull request again adds a version, which
is recorded with the pull request's head commit unless --commit names another. --pr takes the
repository from --repo, then LYRA_REPO, then the git remote.

With --id, a version is added to that artifact.

The output's url always serves the latest version; each entry of versions, newest first, has
a url that never changes.`,
		Args: ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			return app.publishArtifact(cmd, args[0], options)
		},
	}
	flags := publish.Flags()
	flags.StringVar(&options.id, "id", "", "add a version to this artifact")
	flags.StringVarP(&options.repo, "repo", "R", "", "repository the artifact belongs to, as owner/name")
	flags.Int64Var(&options.pull, "pr", 0, "pull request the artifact belongs to")
	flags.StringVar(&options.name, "name", "", "name within the pull request (default: the file or directory name)")
	flags.StringVarP(
		&options.title,
		"title",
		"t",
		"",
		"title (default for a new artifact: its name, or the file or directory name)",
	)
	flags.StringVarP(&options.description, "description", "d", "", "description")
	flags.StringVarP(&options.note, "note", "n", "", "what changed in this version")
	flags.StringVar(&options.commit, "commit", "", "commit this version is for (default: the pull request's head)")
	publish.MarkFlagsMutuallyExclusive("id", "repo")
	publish.MarkFlagsMutuallyExclusive("id", "pr")
	publish.MarkFlagsMutuallyExclusive("id", "name")
	return publish
}

func (app *app) publishArtifact(cmd *cobra.Command, source string, options artifactPublishOptions) error {
	info, err := os.Stat(source)
	if err != nil {
		return UsageError{err}
	}
	absolute, err := filepath.Abs(source)
	if err != nil {
		return err
	}
	base := filepath.Base(absolute)
	if !info.IsDir() {
		base = strings.TrimSuffix(base, filepath.Ext(base))
	}
	switch {
	case cmd.Flags().Changed("pr"):
		if options.pull < 1 {
			return UsageError{errors.New("--pr must be a pull request number")}
		}
		if options.repo, err = app.client.repository(cmd); err != nil {
			return err
		}
		if options.name == "" {
			options.name = base
		}
	case options.name != "":
		return UsageError{errors.New("--name needs --pr")}
	case options.id == "" && options.title == "":
		options.title = base
	}
	contentType, content, err := artifactContent(source, info)
	if err != nil {
		return err
	}
	defer content.Close()
	return app.show(cmd)(app.sendArtifact(cmd, options, contentType, content))
}

func (app *app) sendArtifact(
	cmd *cobra.Command,
	options artifactPublishOptions,
	contentType string,
	content io.Reader,
) (*http.Response, error) {
	if options.id != "" {
		params := lyraapi.AddArtifactVersionParams{
			Title:       &options.title,
			Description: &options.description,
			Note:        &options.note,
			Commit:      &options.commit,
		}
		return app.client.streaming.AddArtifactVersionWithBody(cmd.Context(), options.id, &params, contentType, content)
	}
	params := lyraapi.PublishArtifactParams{
		Repo:        &options.repo,
		Pull:        &options.pull,
		Name:        &options.name,
		Title:       &options.title,
		Description: &options.description,
		Note:        &options.note,
		Commit:      &options.commit,
	}
	return app.client.streaming.PublishArtifactWithBody(cmd.Context(), &params, contentType, content)
}

func artifactContent(source string, info fs.FileInfo) (string, io.ReadCloser, error) {
	if !info.IsDir() {
		if extension := strings.ToLower(filepath.Ext(source)); extension != ".html" && extension != ".htm" {
			return "", nil, UsageError{fmt.Errorf("%s isn't an HTML file or a directory", source)}
		}
		file, err := os.Open(source)
		return "text/html", file, err
	}
	if _, err := os.Stat(filepath.Join(source, "index.html")); err != nil {
		return "", nil, UsageError{fmt.Errorf("%s has no index.html", source)}
	}
	reader, writer := io.Pipe()
	go func() {
		writer.CloseWithError(writeArchive(writer, source))
	}()
	return "application/gzip", reader, nil
}

func writeArchive(output io.Writer, source string) error {
	compressed := gzip.NewWriter(output)
	archive := tar.NewWriter(compressed)
	err := filepath.WalkDir(source, func(file string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if file != source && (strings.HasPrefix(entry.Name(), ".") || entry.Name() == "node_modules") {
			if entry.IsDir() {
				return filepath.SkipDir
			}
			return nil
		}
		if !entry.Type().IsRegular() {
			return nil
		}
		return archiveFile(archive, source, file)
	})
	if err != nil {
		return err
	}
	if err := archive.Close(); err != nil {
		return err
	}
	return compressed.Close()
}

func archiveFile(archive *tar.Writer, source, file string) error {
	relative, err := filepath.Rel(source, file)
	if err != nil {
		return err
	}
	handle, err := os.Open(file)
	if err != nil {
		return err
	}
	defer handle.Close()
	info, err := handle.Stat()
	if err != nil {
		return err
	}
	header := &tar.Header{Name: filepath.ToSlash(relative), Mode: 0o644, Size: info.Size(), Typeflag: tar.TypeReg}
	if err := archive.WriteHeader(header); err != nil {
		return err
	}
	_, err = io.Copy(archive, handle)
	return err
}

func (app *app) artifactListCommand() *cobra.Command {
	var repo string
	var pull int64
	list := &cobra.Command{
		Use:   "list",
		Short: "List artifacts, pinned ones first, then the most recently updated",
		Long: `List every artifact you can read. --repo and --pr keep those of one repository or pull request;
--pr takes the repository from --repo, then LYRA_REPO, then the git remote.`,
		Args: ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			if cmd.Flags().Changed("pr") {
				if pull < 1 {
					return UsageError{errors.New("--pr must be a pull request number")}
				}
				found, err := app.client.repository(cmd)
				if err != nil {
					return err
				}
				repo = found
			}
			params := lyraapi.ListArtifactsParams{Repo: &repo, Pull: &pull}
			return app.show(cmd)(app.client.api.ListArtifacts(cmd.Context(), &params))
		},
	}
	list.Flags().StringVarP(&repo, "repo", "R", "", "only this repository's artifacts, as owner/name")
	list.Flags().Int64Var(&pull, "pr", 0, "only this pull request's artifacts")
	return list
}

func (app *app) artifactViewCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "view <id>",
		Short: "Show an artifact with its versions and URLs",
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			return app.show(cmd)(app.client.api.GetArtifact(cmd.Context(), args[0]))
		},
	}
}

func (app *app) artifactEditCommand() *cobra.Command {
	var title, description string
	var pinned bool
	edit := &cobra.Command{
		Use:   "edit <id>",
		Short: "Change an artifact's title or description, or pin it",
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			var changes lyraapi.EditArtifactRequest
			if cmd.Flags().Changed("title") {
				changes.Title = &title
			}
			if cmd.Flags().Changed("description") {
				changes.Description = &description
			}
			if cmd.Flags().Changed("pin") {
				changes.Pinned = &pinned
			}
			if changes == (lyraapi.EditArtifactRequest{}) {
				return UsageError{errors.New("nothing to change; pass --title, --description or --pin")}
			}
			return app.show(cmd)(app.client.api.EditArtifact(cmd.Context(), args[0], changes))
		},
	}
	flags := edit.Flags()
	flags.StringVarP(&title, "title", "t", "", "title")
	flags.StringVarP(&description, "description", "d", "", "description")
	flags.BoolVar(&pinned, "pin", false, "list the artifact first (--pin=false to unpin)")
	return edit
}

func (app *app) artifactDeleteCommand() *cobra.Command {
	var version int64
	var yes bool
	remove := &cobra.Command{
		Use:   "delete <id>",
		Short: "Delete an artifact, or one of its versions",
		Args:  ExactArgs(1),
		RunE: func(cmd *cobra.Command, args []string) error {
			if !yes {
				return UsageError{errors.New("artifact delete is permanent; pass --yes")}
			}
			if !cmd.Flags().Changed("version") {
				return app.show(cmd)(app.client.api.DeleteArtifact(cmd.Context(), args[0]))
			}
			if version < 1 {
				return UsageError{errors.New("--version must be a version number")}
			}
			return app.show(cmd)(app.client.api.DeleteArtifactVersion(cmd.Context(), args[0], version))
		},
	}
	remove.Flags().Int64Var(&version, "version", 0, "delete only this version")
	remove.Flags().BoolVarP(&yes, "yes", "y", false, "confirm permanent deletion")
	return remove
}
