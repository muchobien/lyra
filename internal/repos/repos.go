package repos

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"
)

var ErrNotFound = errors.New("not found")

const (
	Verified   = "verified"
	Unverified = "unverified"
	Unsigned   = "unsigned"
)

type Git struct{}

type Signature struct {
	Status      string `json:"status"`
	Fingerprint string `json:"fingerprint,omitempty"`
	KeyID       int64  `json:"key_id,omitzero"`
	KeyUser     string `json:"key_user,omitempty"`
	KeyAgent    string `json:"key_agent,omitempty"`
	Payload     []byte `json:"-"`
	Armored     []byte `json:"-"`
}

type Person struct {
	Name  string `json:"name"`
	Email string `json:"email"`
	Date  string `json:"date"`
}

type Commit struct {
	SHA       string    `json:"sha"`
	Parents   []string  `json:"parents"`
	Author    Person    `json:"author"`
	Committer Person    `json:"committer"`
	Subject   string    `json:"subject"`
	Body      string    `json:"body"`
	Signature Signature `json:"signature"`
}

type Tag struct {
	Name      string    `json:"name"`
	Target    string    `json:"target"`
	Annotated bool      `json:"annotated"`
	Tagger    *Person   `json:"tagger,omitempty"`
	Message   string    `json:"message,omitempty"`
	Signature Signature `json:"signature"`
}

type Entry struct {
	Name string `json:"name"`
	Type string `json:"type"`
	Mode string `json:"mode"`
	SHA  string `json:"sha"`
	Size int64  `json:"size"`
}

type Ref struct {
	Name string `json:"name"`
	SHA  string `json:"sha"`
}

var signatureStart = regexp.MustCompile(
	`(?m)^-----BEGIN (PGP|SSH) SIGNATURE-----$|^-----BEGIN SIGNED MESSAGE-----$`,
)

func (g Git) command(ctx context.Context, dir string, stdin []byte, args ...string) ([]byte, []byte, error) {
	cmd := exec.CommandContext(ctx, "git", args...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "GIT_CONFIG_NOSYSTEM=1", "GIT_CONFIG_GLOBAL=/dev/null", "GIT_TERMINAL_PROMPT=0")
	if stdin != nil {
		cmd.Stdin = bytes.NewReader(stdin)
	}
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	err := cmd.Run()
	return stdout.Bytes(), stderr.Bytes(), err
}

func (g Git) run(ctx context.Context, dir string, args ...string) ([]byte, []byte, error) {
	return g.command(ctx, dir, nil, args...)
}

func (g Git) objects(ctx context.Context, dir string, shas []string) (map[string][]byte, error) {
	objects := map[string][]byte{}
	if len(shas) == 0 {
		return objects, nil
	}
	stdout, stderr, err := g.command(ctx, dir, []byte(strings.Join(shas, "\n")+"\n"), "cat-file", "--batch")
	if err != nil {
		return nil, fmt.Errorf("cat-file --batch: %v: %s", err, stderr)
	}
	for len(stdout) > 0 {
		header, rest, found := bytes.Cut(stdout, []byte("\n"))
		if !found {
			break
		}
		fields := strings.Fields(string(header))
		if len(fields) != 3 {
			return nil, fmt.Errorf("cat-file --batch: unexpected header %q", header)
		}
		size, err := strconv.Atoi(fields[2])
		if err != nil || size+1 > len(rest) {
			return nil, fmt.Errorf("cat-file --batch: bad size in %q", header)
		}
		objects[fields[0]] = rest[:size]
		stdout = rest[size+1:]
	}
	return objects, nil
}

func commitSignature(raw []byte) Signature {
	headers, message := raw, []byte(nil)
	if end := bytes.Index(raw, []byte("\n\n")); end >= 0 {
		headers, message = raw[:end+1], raw[end+1:]
	}
	var payload, armored bytes.Buffer
	inSignature := false
	for _, line := range bytes.SplitAfter(headers, []byte("\n")) {
		if inSignature && bytes.HasPrefix(line, []byte(" ")) {
			armored.Write(line[1:])
			continue
		}
		inSignature = false
		if value, isSignature := bytes.CutPrefix(line, []byte("gpgsig ")); isSignature {
			inSignature = true
			armored.Write(value)
			continue
		}
		if value, isSignature := bytes.CutPrefix(line, []byte("gpgsig-sha256 ")); isSignature {
			inSignature = true
			armored.Write(value)
			continue
		}
		payload.Write(line)
	}
	if armored.Len() == 0 {
		return Signature{Status: Unsigned}
	}
	payload.Write(message)
	return Signature{Status: Unverified, Payload: payload.Bytes(), Armored: armored.Bytes()}
}

func tagSignature(raw []byte) Signature {
	matches := signatureStart.FindAllIndex(raw, -1)
	if matches == nil {
		return Signature{Status: Unsigned}
	}
	start := matches[len(matches)-1][0]
	return Signature{Status: Unverified, Payload: raw[:start], Armored: raw[start:]}
}

func (g Git) Init(ctx context.Context, dir string) error {
	cmd := exec.CommandContext(ctx, "git", "init", "--quiet", "--bare", "--initial-branch=main", dir)
	cmd.Env = append(os.Environ(), "GIT_CONFIG_NOSYSTEM=1", "GIT_CONFIG_GLOBAL=/dev/null")
	if output, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("git init: %v: %s", err, output)
	}
	return nil
}

func (g Git) ResolveCommit(ctx context.Context, dir, rev string) (string, error) {
	if rev == "" || strings.HasPrefix(rev, "-") {
		return "", ErrNotFound
	}
	stdout, _, err := g.run(ctx, dir, "rev-parse", "--verify", "--quiet", "--end-of-options", rev+"^{commit}")
	if err != nil {
		return "", ErrNotFound
	}
	return strings.TrimSpace(string(stdout)), nil
}

func (g Git) DefaultBranch(ctx context.Context, dir string) string {
	stdout, _, err := g.run(ctx, dir, "symbolic-ref", "--short", "HEAD")
	if err != nil {
		return "main"
	}
	return strings.TrimSpace(string(stdout))
}

func (g Git) Branches(ctx context.Context, dir string) ([]Ref, error) {
	stdout, stderr, err := g.run(ctx, dir, "for-each-ref", "--format=%(refname:short)%00%(objectname)", "refs/heads")
	if err != nil {
		return nil, fmt.Errorf("for-each-ref: %v: %s", err, stderr)
	}
	refs := []Ref{}
	for _, line := range strings.Split(strings.TrimSpace(string(stdout)), "\n") {
		name, sha, found := strings.Cut(line, "\x00")
		if found {
			refs = append(refs, Ref{Name: name, SHA: sha})
		}
	}
	return refs, nil
}

const logFormat = "%H%x00%P%x00%an%x00%ae%x00%aI%x00%cn%x00%ce%x00%cI%x00%s%x00%b%x1e"

func (g Git) Log(ctx context.Context, dir, rev string, limit int, exclude ...string) ([]Commit, error) {
	sha, err := g.ResolveCommit(ctx, dir, rev)
	if err != nil {
		return nil, err
	}
	args := []string{"log", "--max-count=" + strconv.Itoa(limit), "--format=" + logFormat, sha}
	for _, excluded := range exclude {
		args = append(args, "^"+excluded)
	}
	stdout, stderr, err := g.run(ctx, dir, append(args, "--")...)
	if err != nil {
		return nil, fmt.Errorf("git log: %v: %s", err, stderr)
	}
	commits := []Commit{}
	shas := []string{}
	for _, record := range strings.Split(string(stdout), "\x1e") {
		record = strings.TrimLeft(record, "\n")
		if record == "" {
			continue
		}
		fields := strings.SplitN(record, "\x00", 10)
		if len(fields) < 10 {
			continue
		}
		commits = append(commits, Commit{
			SHA:       fields[0],
			Parents:   strings.Fields(fields[1]),
			Author:    Person{Name: fields[2], Email: fields[3], Date: fields[4]},
			Committer: Person{Name: fields[5], Email: fields[6], Date: fields[7]},
			Subject:   fields[8],
			Body:      strings.TrimSpace(fields[9]),
		})
		shas = append(shas, fields[0])
	}
	objects, err := g.objects(ctx, dir, shas)
	if err != nil {
		return nil, err
	}
	for index := range commits {
		commits[index].Signature = commitSignature(objects[commits[index].SHA])
	}
	return commits, nil
}

func (g Git) Commit(ctx context.Context, dir, rev string) (Commit, error) {
	commits, err := g.Log(ctx, dir, rev, 1)
	if err != nil {
		return Commit{}, err
	}
	if len(commits) != 1 {
		return Commit{}, ErrNotFound
	}
	return commits[0], nil
}

func (g Git) Patch(ctx context.Context, dir, sha string) (string, error) {
	stdout, stderr, err := g.run(ctx, dir, "show", "--format=", "--stat", "--patch", "--no-color", sha, "--")
	if err != nil {
		return "", fmt.Errorf("git show: %v: %s", err, stderr)
	}
	return string(stdout), nil
}

func (g Git) MergeBase(ctx context.Context, dir, first, second string) (string, error) {
	stdout, _, err := g.run(ctx, dir, "merge-base", first, second)
	if err != nil {
		return "", ErrNotFound
	}
	return strings.TrimSpace(string(stdout)), nil
}

func (g Git) IsAncestor(ctx context.Context, dir, ancestor, descendant string) (bool, error) {
	_, stderr, err := g.run(ctx, dir, "merge-base", "--is-ancestor", ancestor, descendant)
	if exitError, exited := errors.AsType[*exec.ExitError](err); exited && exitError.ExitCode() == 1 {
		return false, nil
	}
	if err != nil {
		return false, fmt.Errorf("merge-base --is-ancestor: %v: %s", err, stderr)
	}
	return true, nil
}

func (g Git) UpdateRef(ctx context.Context, dir, ref, newSHA, oldSHA string) error {
	args := []string{"update-ref", ref, newSHA}
	if newSHA == "" {
		args = []string{"update-ref", "-d", ref}
	}
	if oldSHA != "" {
		args = append(args, oldSHA)
	}
	if _, stderr, err := g.run(ctx, dir, args...); err != nil {
		return fmt.Errorf("update-ref %s: %v: %s", ref, err, stderr)
	}
	return nil
}

func (g Git) MergeTree(ctx context.Context, dir, base, head string) (string, []string, error) {
	return g.MergeTreeFrom(ctx, dir, "", base, head)
}

func (g Git) MergeTreeFrom(ctx context.Context, dir, mergeBase, base, head string) (string, []string, error) {
	args := []string{"merge-tree", "--write-tree", "--name-only", "--no-messages", "-z"}
	if mergeBase != "" {
		args = append(args, "--merge-base="+mergeBase)
	}
	stdout, stderr, err := g.run(ctx, dir, append(args, base, head)...)
	exitError, exited := errors.AsType[*exec.ExitError](err)
	conflicted := exited && exitError.ExitCode() == 1
	if err != nil && !conflicted {
		return "", nil, fmt.Errorf("merge-tree: %v: %s", err, stderr)
	}
	fields := strings.Split(strings.TrimRight(string(stdout), "\x00"), "\x00")
	conflicts := []string{}
	for _, path := range fields[1:] {
		if path != "" && !slices.Contains(conflicts, path) {
			conflicts = append(conflicts, path)
		}
	}
	return fields[0], conflicts, nil
}

func (g Git) TreeOf(ctx context.Context, dir, sha string) (string, error) {
	stdout, stderr, err := g.run(ctx, dir, "rev-parse", "--verify", sha+"^{tree}")
	if err != nil {
		return "", fmt.Errorf("rev-parse: %v: %s", err, stderr)
	}
	return strings.TrimSpace(string(stdout)), nil
}

func (g Git) WriteCommit(ctx context.Context, dir string, raw []byte) (string, error) {
	stdout, stderr, err := g.command(ctx, dir, raw, "hash-object", "-w", "-t", "commit", "--stdin")
	if err != nil {
		return "", fmt.Errorf("hash-object: %v: %s", err, stderr)
	}
	return strings.TrimSpace(string(stdout)), nil
}

func (g Git) Diff(ctx context.Context, dir, base, head string) (string, error) {
	stdout, stderr, err := g.run(ctx, dir, "diff", "--no-color", "--find-renames", base, head, "--")
	if err != nil {
		return "", fmt.Errorf("git diff: %v: %s", err, stderr)
	}
	return string(stdout), nil
}

func (g Git) Changed(ctx context.Context, dir, from, to, path string) (bool, error) {
	_, stderr, err := g.run(ctx, dir, "diff", "--quiet", from, to, "--", path)
	if exitError, exited := errors.AsType[*exec.ExitError](err); exited && exitError.ExitCode() == 1 {
		return true, nil
	}
	if err != nil {
		return false, fmt.Errorf("git diff --quiet: %v: %s", err, stderr)
	}
	return false, nil
}

type FileChange struct {
	Path      string `json:"path"`
	OldPath   string `json:"old_path,omitempty"`
	Status    string `json:"status"`
	Additions int    `json:"additions"`
	Deletions int    `json:"deletions"`
	Binary    bool   `json:"binary,omitzero"`
}

var fileStatuses = map[byte]string{
	'A': "added",
	'D': "deleted",
	'M': "modified",
	'R': "renamed",
	'C': "copied",
	'T': "type-changed",
}

func (g Git) DiffFiles(ctx context.Context, dir, base, head string) ([]FileChange, error) {
	stdout, stderr, err := g.run(ctx, dir, "diff", "--find-renames", "--name-status", "-z", base, head, "--")
	if err != nil {
		return nil, fmt.Errorf("git diff --name-status: %v: %s", err, stderr)
	}
	files := []FileChange{}
	fields := strings.Split(strings.TrimSuffix(string(stdout), "\x00"), "\x00")
	for index := 0; index+1 < len(fields); index += 2 {
		change := FileChange{Status: fileStatuses[fields[index][0]], Path: fields[index+1]}
		if fields[index][0] == 'R' || fields[index][0] == 'C' {
			change.OldPath = fields[index+1]
			change.Path = fields[index+2]
			index++
		}
		files = append(files, change)
	}
	stdout, stderr, err = g.run(ctx, dir, "diff", "--find-renames", "--numstat", "-z", base, head, "--")
	if err != nil {
		return nil, fmt.Errorf("git diff --numstat: %v: %s", err, stderr)
	}
	counts := strings.Split(strings.TrimSuffix(string(stdout), "\x00"), "\x00")
	for index, file := 0, 0; index < len(counts) && file < len(files); file++ {
		numbers := strings.Split(counts[index], "\t")
		index++
		if len(numbers) == 3 && numbers[2] == "" {
			index += 2
		}
		if len(numbers) < 2 {
			continue
		}
		if numbers[0] == "-" {
			files[file].Binary = true
			continue
		}
		files[file].Additions, _ = strconv.Atoi(numbers[0])
		files[file].Deletions, _ = strconv.Atoi(numbers[1])
	}
	return files, nil
}

const tagFormat = "%(refname:short)%00%(objecttype)%00%(*objectname)%00%(objectname)" +
	"%00%(taggername)%00%(taggeremail:trim)%00%(taggerdate:iso-strict)%00%(contents:subject)%1e"

func (g Git) Tags(ctx context.Context, dir string) ([]Tag, error) {
	stdout, stderr, err := g.run(ctx, dir, "for-each-ref", "--sort=-creatordate", "--format="+tagFormat, "refs/tags")
	if err != nil {
		return nil, fmt.Errorf("for-each-ref: %v: %s", err, stderr)
	}
	tags := []Tag{}
	tagObjects := []string{}
	for _, record := range strings.Split(string(stdout), "\x1e") {
		record = strings.TrimLeft(record, "\n")
		if record == "" {
			continue
		}
		fields := strings.SplitN(record, "\x00", 8)
		if len(fields) < 8 {
			continue
		}
		tag := Tag{Name: fields[0], Target: fields[3], Signature: Signature{Status: Unsigned}}
		if fields[1] == "tag" {
			tag.Annotated = true
			tag.Target = fields[2]
			tag.Tagger = &Person{Name: fields[4], Email: fields[5], Date: fields[6]}
			tag.Message = fields[7]
			tagObjects = append(tagObjects, fields[3])
		}
		tags = append(tags, tag)
	}
	objects, err := g.objects(ctx, dir, tagObjects)
	if err != nil {
		return nil, err
	}
	objectIndex := 0
	for index := range tags {
		if tags[index].Annotated {
			tags[index].Signature = tagSignature(objects[tagObjects[objectIndex]])
			objectIndex++
		}
	}
	return tags, nil
}

func (g Git) Tree(ctx context.Context, dir, sha, path string) ([]Entry, error) {
	object := sha + "^{tree}"
	if path != "" {
		object = sha + ":" + path
	}
	kind, _, err := g.run(ctx, dir, "cat-file", "-t", object)
	if err != nil || strings.TrimSpace(string(kind)) != "tree" {
		return nil, ErrNotFound
	}
	stdout, stderr, err := g.run(ctx, dir, "ls-tree", "-z", "--long", object)
	if err != nil {
		return nil, fmt.Errorf("ls-tree: %v: %s", err, stderr)
	}
	entries := []Entry{}
	for _, line := range strings.Split(string(stdout), "\x00") {
		meta, name, found := strings.Cut(line, "\t")
		if !found {
			continue
		}
		parts := strings.Fields(meta)
		if len(parts) < 4 {
			continue
		}
		size, _ := strconv.ParseInt(parts[3], 10, 64)
		entries = append(entries, Entry{Name: name, Mode: parts[0], Type: parts[1], SHA: parts[2], Size: size})
	}
	return entries, nil
}

func (g Git) Files(ctx context.Context, dir, sha string) ([]string, error) {
	stdout, stderr, err := g.run(ctx, dir, "ls-tree", "-r", "--name-only", "-z", sha, "--")
	if err != nil {
		return nil, fmt.Errorf("ls-tree: %v: %s", err, stderr)
	}
	files := []string{}
	for _, name := range strings.Split(string(stdout), "\x00") {
		if name != "" {
			files = append(files, name)
		}
	}
	return files, nil
}

func (g Git) Blob(ctx context.Context, dir, sha, path string) ([]byte, error) {
	object := sha + ":" + path
	kind, _, err := g.run(ctx, dir, "cat-file", "-t", object)
	if err != nil || strings.TrimSpace(string(kind)) != "blob" {
		return nil, ErrNotFound
	}
	stdout, stderr, err := g.run(ctx, dir, "cat-file", "blob", object)
	if err != nil {
		return nil, fmt.Errorf("cat-file: %v: %s", err, stderr)
	}
	return stdout, nil
}

func (g Git) AheadBehind(ctx context.Context, dir, base, head string) (int, int, error) {
	stdout, stderr, err := g.run(ctx, dir, "rev-list", "--left-right", "--count", base+"..."+head, "--")
	if err != nil {
		return 0, 0, fmt.Errorf("rev-list --left-right: %v: %s", err, stderr)
	}
	counts := strings.Fields(string(stdout))
	if len(counts) != 2 {
		return 0, 0, fmt.Errorf("rev-list --left-right: unexpected output %q", stdout)
	}
	behind, _ := strconv.Atoi(counts[0])
	ahead, _ := strconv.Atoi(counts[1])
	return ahead, behind, nil
}

type BlameCommit struct {
	SHA     string `json:"sha"`
	Author  string `json:"author"`
	Date    string `json:"date"`
	Summary string `json:"summary"`
}

type BlameLine struct {
	SHA  string
	Text string
}

var blameHeader = regexp.MustCompile(`^([0-9a-f]{40,64}) \d+ \d+`)

func (g Git) Blame(ctx context.Context, dir, sha, path string) ([]BlameLine, map[string]BlameCommit, error) {
	stdout, stderr, err := g.run(ctx, dir, "blame", "--porcelain", sha, "--", path)
	if err != nil {
		return nil, nil, fmt.Errorf("git blame: %v: %s", err, stderr)
	}
	lines := []BlameLine{}
	commits := map[string]BlameCommit{}
	current := BlameCommit{}
	for _, line := range strings.Split(strings.TrimSuffix(string(stdout), "\n"), "\n") {
		if text, found := strings.CutPrefix(line, "\t"); found {
			lines = append(lines, BlameLine{SHA: current.SHA, Text: text})
			continue
		}
		if match := blameHeader.FindStringSubmatch(line); match != nil {
			current = commits[match[1]]
			current.SHA = match[1]
			commits[current.SHA] = current
			continue
		}
		key, value, _ := strings.Cut(line, " ")
		switch key {
		case "author":
			current.Author = value
		case "author-time":
			seconds, _ := strconv.ParseInt(value, 10, 64)
			current.Date = time.Unix(seconds, 0).UTC().Format(time.RFC3339)
		case "summary":
			current.Summary = value
		}
		commits[current.SHA] = current
	}
	return lines, commits, nil
}

func (g Git) Archive(ctx context.Context, dir, format, prefix, sha string, output io.Writer) error {
	cmd := exec.CommandContext(ctx, "git", "archive", "--format="+format, "--prefix="+prefix, sha)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "GIT_CONFIG_NOSYSTEM=1", "GIT_CONFIG_GLOBAL=/dev/null")
	cmd.Stdout = output
	var stderr bytes.Buffer
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		return fmt.Errorf("git archive: %v: %s", err, stderr.Bytes())
	}
	return nil
}

func (g Git) ValidRef(ctx context.Context, ref string) bool {
	_, _, err := g.run(ctx, "", "check-ref-format", ref)
	return err == nil
}

func (g Git) RevList(ctx context.Context, dir, rev string, exclude ...string) ([]string, error) {
	args := []string{"rev-list", rev}
	for _, excluded := range exclude {
		args = append(args, "^"+excluded)
	}
	stdout, stderr, err := g.run(ctx, dir, append(args, "--")...)
	if err != nil {
		return nil, fmt.Errorf("rev-list: %v: %s", err, stderr)
	}
	return strings.Fields(string(stdout)), nil
}

func (g Git) Refs(ctx context.Context, dir string) (map[string]string, error) {
	stdout, stderr, err := g.run(ctx, dir, "for-each-ref", "--format=%(refname) %(objectname)")
	if err != nil {
		return nil, fmt.Errorf("for-each-ref: %v: %s", err, stderr)
	}
	refs := map[string]string{}
	for _, line := range strings.Split(strings.TrimSpace(string(stdout)), "\n") {
		if name, sha, found := strings.Cut(line, " "); found {
			refs[name] = sha
		}
	}
	return refs, nil
}

func (g Git) remote(ctx context.Context, dir string, config []string, args ...string) ([]byte, error) {
	cmd := exec.CommandContext(ctx, "git", args...)
	cmd.Dir = dir
	cmd.Env = append(
		os.Environ(),
		"GIT_CONFIG_NOSYSTEM=1",
		"GIT_CONFIG_GLOBAL=/dev/null",
		"GIT_TERMINAL_PROMPT=0",
		"GIT_CONFIG_COUNT="+strconv.Itoa(len(config)),
	)
	for index, entry := range config {
		key, value, _ := strings.Cut(entry, "=")
		cmd.Env = append(cmd.Env,
			"GIT_CONFIG_KEY_"+strconv.Itoa(index)+"="+key,
			"GIT_CONFIG_VALUE_"+strconv.Itoa(index)+"="+value,
		)
	}
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		return nil, fmt.Errorf("git %s: %v: %s", args[0], err, strings.TrimSpace(stderr.String()))
	}
	return stdout.Bytes(), nil
}

func (g Git) RemoteHead(ctx context.Context, dir, url string, config []string) (string, error) {
	stdout, err := g.remote(ctx, dir, config, "ls-remote", "--symref", url, "HEAD")
	if err != nil {
		return "", err
	}
	for _, line := range strings.Split(string(stdout), "\n") {
		target, found := strings.CutPrefix(line, "ref: refs/heads/")
		if found {
			branch, _, _ := strings.Cut(target, "\t")
			return branch, nil
		}
	}
	return "", nil
}

func (g Git) Fetch(ctx context.Context, dir, url string, config []string, refspecs ...string) error {
	args := append([]string{"fetch", "--quiet", "--prune", "--no-tags", "--no-write-fetch-head", url}, refspecs...)
	_, err := g.remote(ctx, dir, config, args...)
	return err
}

func (g Git) Push(ctx context.Context, dir, url string, config []string, sha, ref, expected string) error {
	lease := "--force-with-lease=" + ref + ":" + expected
	_, err := g.remote(ctx, dir, config, "push", "--quiet", "--porcelain", lease, url, sha+":"+ref)
	return err
}

func (g Git) SetHead(ctx context.Context, dir, branch string) error {
	if _, stderr, err := g.run(ctx, dir, "symbolic-ref", "HEAD", "refs/heads/"+branch); err != nil {
		return fmt.Errorf("symbolic-ref: %v: %s", err, stderr)
	}
	return nil
}

func (g Git) Fsck(ctx context.Context, dir string) error {
	if _, stderr, err := g.run(ctx, dir, "fsck", "--connectivity-only", "--no-dangling", "--no-progress"); err != nil {
		return fmt.Errorf("git fsck: %v: %s", err, strings.TrimSpace(string(stderr)))
	}
	return nil
}
