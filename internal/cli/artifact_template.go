package cli

import (
	"cmp"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"os/exec"
	"path/filepath"
	"slices"
	"strings"

	"github.com/spf13/cobra"

	"github.com/muchobien/lyra/internal/cli/lyraapi"
	"github.com/muchobien/lyra/internal/templates"
)

func (app *app) artifactTemplatesCommand() *cobra.Command {
	return &cobra.Command{
		Use:   "templates",
		Short: "List the templates artifacts can be built from, with the schema of their data.json",
		Long: `List the templates lyra artifact publish --template accepts: Lyra's own, and those in the
.lyra/templates directory of the git repository you are in. One of the repository's replaces
Lyra's of the same name.`,
		Args: ExactArgs(0),
		RunE: func(cmd *cobra.Command, args []string) error {
			listed, err := templates.List(repositoryTemplates(cmd))
			if err != nil {
				return err
			}
			return app.emitIndented(cmd, listed)
		},
	}
}

func repositoryTemplates(cmd *cobra.Command) string {
	output, err := exec.CommandContext(cmd.Context(), "git", "rev-parse", "--show-toplevel").Output()
	if err != nil {
		return ""
	}
	return filepath.Join(strings.TrimSpace(string(output)), ".lyra", "templates")
}

func (app *app) templateContent(
	cmd *cobra.Command,
	source string,
	info fs.FileInfo,
	base string,
	options artifactPublishOptions,
) (io.ReadCloser, error) {
	template, err := templates.Find(repositoryTemplates(cmd), options.template)
	if err != nil {
		return nil, UsageError{err}
	}
	files := []string{}
	dataFile := source
	if info.IsDir() {
		dataFile = filepath.Join(source, templates.DataFile)
		if files, err = artifactFiles(source); err != nil {
			return nil, err
		}
		files = slices.DeleteFunc(files, func(file string) bool { return file == templates.DataFile })
	} else if strings.ToLower(filepath.Ext(source)) != ".json" {
		return nil, UsageError{fmt.Errorf("%s isn't a directory or a JSON file", source)}
	}
	data, err := os.ReadFile(dataFile)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, err
	}
	title := options.title
	if title == "" {
		if title, err = app.publishedTitle(cmd, options); err != nil {
			return nil, err
		}
	}
	rendered, err := template.Render(cmp.Or(title, base), data, source, files)
	if err != nil {
		return nil, UsageError{err}
	}
	for name := range rendered {
		if slices.Contains(files, name) {
			return nil, UsageError{fmt.Errorf("%s is also a file of template %s; rename it", name, options.template)}
		}
	}
	return archiveReader(source, files, rendered), nil
}

func (app *app) publishedTitle(cmd *cobra.Command, options artifactPublishOptions) (string, error) {
	if options.id != "" {
		artifact, _, err := decode[lyraapi.Artifact](app.client.api.GetArtifact(cmd.Context(), options.id))
		return artifact.Title, err
	}
	params := lyraapi.ListArtifactsParams{Repo: &options.repo, Pull: &options.pull}
	listed, _, err := decode[[]lyraapi.Artifact](app.client.api.ListArtifacts(cmd.Context(), &params))
	for _, artifact := range listed {
		if artifact.Name == options.name {
			return artifact.Title, err
		}
	}
	return "", err
}
