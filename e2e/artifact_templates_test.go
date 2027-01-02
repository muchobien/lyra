package e2e

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestArtifactTemplates(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	token := adminToken(test, srv)
	publish := func(target any, args ...string) {
		test.Helper()
		lyraJSON(test, srv, token, target, append([]string{"artifact", "publish"}, args...)...)
	}
	wantPage := func(address string, contains ...string) string {
		test.Helper()
		response, content := fetch(http.MethodGet, address, nil)
		for _, text := range contains {
			if response.StatusCode != http.StatusOK || !strings.Contains(content, text) {
				test.Errorf("%s = %d, without %q:\n%s", address, response.StatusCode, text, content)
			}
		}
		return content
	}

	var listed []struct {
		Name, Description, Source string
		Schema                    map[string]any
	}
	lyraJSON(test, srv, token, &listed, "artifact", "templates")
	names := []string{}
	for _, template := range listed {
		names = append(names, template.Name)
		if template.Description == "" || template.Source != "lyra" || template.Schema["type"] != "object" {
			test.Errorf("template = %+v", template)
		}
	}
	if strings.Join(names, " ") != "checklist compare gallery options report walkthrough" {
		test.Errorf("templates = %v", names)
	}

	screens := filepath.Join(test.TempDir(), "screens")
	writeFiles(test, screens, map[string]string{
		"before/home.svg":       "<svg/>",
		"after/home.svg":        "<svg> </svg>",
		"menu_before.svg":       "<svg/>",
		"menu_after.svg":        "<svg/>",
		"wide-list-develop.svg": "<svg/>",
		"wide-list-pr.svg":      "<svg>1</svg>",
		"new-after.svg":         "<svg/>",
		"data.json":             `{"after":"This <PR>","notes":{"wide list":"**bold** <script>x</script>"}}`,
	})
	var compared artifactJSON
	publish(&compared, screens, "--template", "compare", "--title", "Home & menu")
	content := wantPage(compared.URL, "<title>Home &amp; menu</title>", "3 of 4 screenshots changed", "<h2>home</h2>",
		"<h2>menu</h2>", "<h2>new</h2>", "<h2>wide list</h2>", "no change", "only This &lt;PR&gt;", "<strong>bold</strong>",
		`src="before/home.svg"`)
	if strings.Contains(content, "<script>x") {
		test.Errorf("raw HTML in a note reached the page")
	}
	wantPage(compared.URL+"style.css", "--canvas")
	wantPage(compared.URL+"after/home.svg", "<svg> </svg>")
	if response, _ := fetch(http.MethodGet, compared.URL+"data.json", nil); response.StatusCode != http.StatusNotFound {
		test.Errorf("data.json = %d, want 404", response.StatusCode)
	}

	writeFiles(test, screens, map[string]string{"data.json": `{"captions":{"menu_after.svg":"The menu"}}`})
	publish(&compared, screens, "--template", "gallery", "--id", compared.ID)
	wantPage(compared.URL, "The menu")
	wantPage(compared.URL, "<title>Home &amp; menu</title>", "7 images", "<h2>before</h2>")

	data := func(name, content string) string {
		test.Helper()
		dir := filepath.Join(test.TempDir(), name)
		writeFiles(test, dir, map[string]string{name + ".json": content})
		return filepath.Join(dir, name+".json")
	}
	report := data("load", `{"summary":"Fast","metrics":[{"label":"p99","value":"8 ms","note":"-2","tone":"good"}],
		"sections":[{"title":"Sizes","table":{"columns":["Size"],"rows":[["4 KiB"]]}}]}`)
	var published artifactJSON
	publish(&published, report, "--template", "report")
	wantPage(published.URL, "<title>load</title>", "<p>Fast</p>", `data-tone="good">-2`, "<td>4 KiB</td>")
	publish(&published, data("choice", `{"question":"Which?","options":[{"name":"One","recommended":true,"pros":["Small"]},{"name":"Two"}]}`),
		"--template", "options")
	wantPage(published.URL, "Recommended", "<li>Small</li>", "<h2>Two</h2>")
	publish(&published, data("flow", `{"steps":[{"title":"Push","who":"Agent","code":"a < b"}]}`), "--template", "walkthrough")
	wantPage(published.URL, `class="tag">Agent`, "a &lt; b")
	publish(&published, data("release", `{"items":[{"id":"dns","title":"Move <it>","body":"*now*"}]}`),
		"--template", "checklist", "--database")
	wantPage(published.URL, `data-id="dns"`, "Move &lt;it&gt;", "<em>now</em>", `src="/_/sdk.js"`)

	empty := filepath.Join(test.TempDir(), "empty")
	collision := filepath.Join(test.TempDir(), "collision")
	twice := filepath.Join(test.TempDir(), "twice")
	writeFiles(test, empty, map[string]string{"readme.txt": "x"})
	writeFiles(test, collision, map[string]string{"index.html": "x", "a.png": "x"})
	writeFiles(test, twice, map[string]string{"a-before.png": "x", "before/a.jpg": "y"})
	for _, check := range []struct {
		message string
		args    []string
	}{
		{"no template", []string{screens, "--template", "nothing"}},
		{"not a path", []string{screens, "--template", "../compare"}},
		{"no screenshots with before or after", []string{empty, "--template", "compare"}},
		{"no images", []string{empty, "--template", "gallery"}},
		{"summary", []string{empty, "--template", "report"}},
		{"index.html is also a file of template gallery", []string{collision, "--template", "gallery"}},
		{"the same side", []string{twice, "--template", "compare"}},
		{"sumary", []string{data("typo", `{"summary":"x","sumary":"x"}`), "--template", "report"}},
		{"sections[0].image", []string{data("type", `{"summary":"x","sections":[{"title":"x","image":1}]}`), "--template", "report"}},
		{"gone.png isn't in the published directory",
			[]string{data("gone", `{"summary":"x","sections":[{"title":"x","image":"gone.png"}]}`), "--template", "report"}},
		{"two items have the id a",
			[]string{data("ids", `{"items":[{"id":"a","title":"x"},{"id":"a","title":"y"}]}`), "--template", "checklist"}},
		{"items[0].id", []string{data("id", `{"items":[{"id":"a b","title":"x"}]}`), "--template", "checklist"}},
		{"two options have the name One",
			[]string{data("names", `{"question":"x","options":[{"name":"One"},{"name":"One"}]}`), "--template", "options"}},
		{"data.json", []string{data("broken", `{`), "--template", "report"}},
		{"isn't a directory or a JSON file", []string{filepath.Join(empty, "readme.txt"), "--template", "report"}},
	} {
		result := runLyra(test, srv, token, append([]string{"artifact", "publish"}, check.args...)...)
		if result.code != 2 || !strings.Contains(result.stderr, check.message) {
			test.Errorf("publish %v: exit %d %s, want 2 with %q", check.args, result.code, result.stderr, check.message)
		}
	}
}

func TestRepositoryTemplates(test *testing.T) {
	srv, fetch := startArtifactsServer(test)
	token := adminToken(test, srv)
	source := newSource(test)
	writeFiles(test, filepath.Join(source, ".lyra", "templates"), map[string]string{
		"notes/index.html":   `<h1>{{.Title}}</h1>{{markdown .Data.text}}<img src="logo.svg">{{.Data.missing}}`,
		"notes/logo.svg":     "<svg/>",
		"notes/schema.json":  `{"description":"Notes","type":"object","required":["text"],"properties":{"text":{"type":"string"}}}`,
		"gallery/index.html": "{{len .Images}} of ours",
		"gallery/style.css":  "ours",
		"broken/index.html":  "{{.Nope}}",
	})
	inside := filepath.Join(source, "sub")
	writeFiles(test, inside, map[string]string{"note.json": `{"text":"*hi*"}`, "pictures/a.png": "x"})
	srv.directory = inside

	var listed []struct{ Name, Description, Source string }
	lyraJSON(test, srv, token, &listed, "artifact", "templates")
	if len(listed) != 8 {
		test.Fatalf("templates = %+v", listed)
	}
	for _, template := range listed {
		own := template.Source != "lyra"
		if own != (template.Name == "notes" || template.Name == "gallery" || template.Name == "broken") {
			test.Errorf("template = %+v", template)
		}
	}

	var published artifactJSON
	lyraJSON(test, srv, token, &published, "artifact", "publish", "note.json", "--template", "notes")
	if _, content := fetch(http.MethodGet, published.URL, nil); content != "<h1>note</h1><p><em>hi</em></p>\n<img src=\"logo.svg\">" {
		test.Errorf("page = %q", content)
	}
	if err := os.WriteFile(filepath.Join(source, ".lyra", "templates", "notes", "logo.svg"), []byte("changed"), 0o600); err != nil {
		test.Fatal(err)
	}
	if _, content := fetch(http.MethodGet, published.URL+"logo.svg", nil); content != "<svg/>" {
		test.Errorf("a published template file changed: %q", content)
	}
	lyraJSON(test, srv, token, &published, "artifact", "publish", "pictures", "--template", "gallery")
	if _, content := fetch(http.MethodGet, published.URL, nil); content != "1 of ours" {
		test.Errorf("page = %q", content)
	}
	if _, content := fetch(http.MethodGet, published.URL+"style.css", nil); content != "ours" {
		test.Errorf("style = %q", content)
	}
	result := runLyra(test, srv, token, "artifact", "publish", "note.json", "--template", "broken")
	if result.code != 2 || !strings.Contains(result.stderr, "index.html:1") {
		test.Errorf("broken template: exit %d %s", result.code, result.stderr)
	}
}
