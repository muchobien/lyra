package templates

import (
	"bytes"
	"crypto/sha256"
	"embed"
	"encoding/json/v2"
	"errors"
	"fmt"
	"html/template"
	"image"
	_ "image/gif"
	_ "image/jpeg"
	_ "image/png"
	"io/fs"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"slices"
	"strings"

	"github.com/danielgtaylor/huma/v2"
	"github.com/yuin/goldmark"
	"github.com/yuin/goldmark/extension"
)

const (
	DataFile   = "data.json"
	pageFile   = "index.html"
	schemaFile = "schema.json"
	styleFile  = "style.css"
)

//go:embed builtin
var builtin embed.FS

var markdown = goldmark.New(goldmark.WithExtensions(extension.GFM))

var imageExtensions = []string{".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".svg"}

var statePatterns = []*regexp.Regexp{
	regexp.MustCompile(`(?i)(?:^|[^a-z0-9])(before|after)(?:$|[^a-z0-9])`),
	regexp.MustCompile(`(?i)(?:^|[^a-z0-9])(develop|pr)(?:$|[^a-z0-9])`),
}

type Template struct {
	Name        string       `json:"name"`
	Description string       `json:"description"`
	Source      string       `json:"source"`
	Schema      *huma.Schema `json:"schema"`
	files       fs.FS
}

type Image struct {
	Path   string
	Name   string
	Group  string
	Width  int
	Height int
	hash   [sha256.Size]byte
}

type Pair struct {
	Name   string
	Before *Image
	After  *Image
	Same   bool
}

type page struct {
	Title   string
	Data    map[string]any
	Images  []Image
	Pairs   []Pair
	Changed int
}

type inputError struct{ error }

func List(repository string) ([]Template, error) {
	names := []string{}
	builtins, err := fs.Glob(builtin, "builtin/*/"+pageFile)
	if err != nil {
		return nil, err
	}
	own := []string{}
	if repository != "" {
		if own, err = fs.Glob(os.DirFS(repository), "*/"+pageFile); err != nil {
			return nil, err
		}
	}
	for _, found := range slices.Concat(builtins, own) {
		names = append(names, path.Base(path.Dir(found)))
	}
	slices.Sort(names)
	listed := []Template{}
	for _, name := range slices.Compact(names) {
		found, err := Find(repository, name)
		if err != nil {
			return nil, err
		}
		listed = append(listed, found)
	}
	return listed, nil
}

func Find(repository, name string) (Template, error) {
	found := Template{Name: name}
	if !fs.ValidPath(name) || name == "." || strings.Contains(name, "/") {
		return found, fmt.Errorf("template %q: want a name, not a path", name)
	}
	if repository != "" {
		found.Source = filepath.Join(repository, name)
		found.files = os.DirFS(found.Source)
		if _, err := fs.Stat(found.files, pageFile); err == nil {
			return found, found.loadSchema()
		}
	}
	files, err := fs.Sub(builtin, "builtin/"+name)
	if err != nil {
		return found, err
	}
	if _, err := fs.Stat(files, pageFile); err != nil {
		return found, fmt.Errorf("no template %q; lyra artifact templates lists them", name)
	}
	found.Source, found.files = "lyra", files
	return found, found.loadSchema()
}

func (found *Template) loadSchema() error {
	content, err := fs.ReadFile(found.files, schemaFile)
	if errors.Is(err, fs.ErrNotExist) {
		return nil
	}
	if err != nil {
		return err
	}
	found.Schema = &huma.Schema{}
	if err := json.Unmarshal(content, found.Schema); err != nil {
		return fmt.Errorf("template %s: %s: %w", found.Name, schemaFile, err)
	}
	found.Description = found.Schema.Description
	return nil
}

func (found *Template) Render(title string, content []byte, source string, files []string) (map[string][]byte, error) {
	data, err := found.data(content)
	if err != nil {
		return nil, err
	}
	filled := page{Title: title, Data: data}
	if filled.Images, err = images(source, files); err != nil {
		return nil, err
	}
	if filled.Pairs, err = pairs(filled.Images); err != nil {
		return nil, err
	}
	for _, pair := range filled.Pairs {
		if !pair.Same {
			filled.Changed++
		}
	}
	return found.render(filled, files)
}

func (found *Template) data(content []byte) (map[string]any, error) {
	data := map[string]any{}
	if len(content) > 0 {
		if err := json.Unmarshal(content, &data); err != nil {
			return nil, fmt.Errorf("%s: %w", DataFile, err)
		}
	}
	if found.Schema == nil {
		return data, nil
	}
	registry := huma.NewMapRegistry("#/components/schemas/", huma.DefaultSchemaNamer)
	var result huma.ValidateResult
	huma.Validate(registry, found.Schema, huma.NewPathBuffer(nil, 0), huma.ModeWriteToServer, data, &result)
	problems := []string{}
	for _, problem := range result.Errors {
		message := problem.Error()
		if detail, ok := errors.AsType[*huma.ErrorDetail](problem); ok {
			message = strings.TrimPrefix(detail.Location+": "+detail.Message, ": ")
		}
		problems = append(problems, message)
	}
	if len(problems) > 0 {
		return nil, fmt.Errorf("%s doesn't fit template %s: %s", DataFile, found.Name, strings.Join(problems, "; "))
	}
	return data, nil
}

func (found *Template) render(filled page, files []string) (map[string][]byte, error) {
	functions := template.FuncMap{
		"markdown": func(source string) (template.HTML, error) {
			var output bytes.Buffer
			err := markdown.Convert([]byte(source), &output)
			return template.HTML(output.String()), err
		},
		"file": func(name string) (string, error) {
			if !slices.Contains(files, path.Clean(name)) {
				return "", inputError{fmt.Errorf("%s isn't in the published directory", name)}
			}
			return name, nil
		},
		"fail": func(message string) (string, error) {
			return "", inputError{errors.New(message)}
		},
	}
	source, err := template.New(pageFile).Funcs(functions).ParseFS(found.files, pageFile)
	if err != nil {
		return nil, fmt.Errorf("template %s: %w", found.Name, err)
	}
	var output bytes.Buffer
	if err := source.Execute(&output, filled); err != nil {
		if failure, ok := errors.AsType[inputError](err); ok {
			err = failure
		}
		return nil, fmt.Errorf("template %s: %w", found.Name, err)
	}
	style, err := builtin.ReadFile("builtin/" + styleFile)
	if err != nil {
		return nil, err
	}
	rendered := map[string][]byte{styleFile: style}
	err = fs.WalkDir(found.files, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil || !entry.Type().IsRegular() || name == schemaFile || strings.HasPrefix(entry.Name(), ".") {
			return err
		}
		rendered[name], err = fs.ReadFile(found.files, name)
		return err
	})
	rendered[pageFile] = output.Bytes()
	return rendered, err
}

func images(source string, files []string) ([]Image, error) {
	found := []Image{}
	for _, file := range files {
		if !slices.Contains(imageExtensions, strings.ToLower(path.Ext(file))) {
			continue
		}
		content, err := os.ReadFile(filepath.Join(source, filepath.FromSlash(file)))
		if err != nil {
			return nil, err
		}
		entry := Image{
			Path:  file,
			Name:  readable(strings.TrimSuffix(path.Base(file), path.Ext(file))),
			Group: strings.TrimPrefix(path.Dir(file), "."),
			hash:  sha256.Sum256(content),
		}
		if config, _, err := image.DecodeConfig(bytes.NewReader(content)); err == nil {
			entry.Width, entry.Height = config.Width, config.Height
		}
		found = append(found, entry)
	}
	return found, nil
}

func pairs(images []Image) ([]Pair, error) {
	found := []Pair{}
	for index := range images {
		current := &images[index]
		name, state := splitState(current.Path)
		if state == "" {
			continue
		}
		position := slices.IndexFunc(found, func(pair Pair) bool { return pair.Name == name })
		if position < 0 {
			position = len(found)
			found = append(found, Pair{Name: name})
		}
		side := &found[position].After
		if state == "before" || state == "develop" {
			side = &found[position].Before
		}
		if *side != nil {
			return nil, fmt.Errorf("%s and %s are the same side of %q", (*side).Path, current.Path, name)
		}
		*side = current
	}
	for index := range found {
		pair := &found[index]
		pair.Same = pair.Before != nil && pair.After != nil && pair.Before.hash == pair.After.hash
	}
	slices.SortFunc(found, func(first, second Pair) int { return strings.Compare(first.Name, second.Name) })
	return found, nil
}

func splitState(file string) (string, string) {
	name := strings.TrimSuffix(file, path.Ext(file))
	for _, pattern := range statePatterns {
		matches := pattern.FindAllStringSubmatchIndex(name, -1)
		if len(matches) == 0 {
			continue
		}
		match := matches[len(matches)-1]
		rest := strings.Trim(name[:match[2]], "-_./ ") + " " + strings.Trim(name[match[3]:], "-_./ ")
		if rest = readable(rest); rest == "" {
			rest = "screenshot"
		}
		return rest, strings.ToLower(name[match[2]:match[3]])
	}
	return "", ""
}

func readable(name string) string {
	return strings.Join(strings.FieldsFunc(name, func(char rune) bool {
		return strings.ContainsRune("-_ ", char)
	}), " ")
}
