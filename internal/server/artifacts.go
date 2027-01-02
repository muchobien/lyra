package server

import (
	"archive/tar"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"mime"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	"github.com/distribution/distribution/v3/registry/storage/driver"

	"github.com/muchobien/lyra/internal/store"
)

const (
	artifactIndex    = "index.html"
	maxArtifactSize  = 100 << 20
	maxArtifactFiles = 20_000
)

type artifactWrite struct {
	store.Artifact
	EventID int64 `json:"event_id"`
}

type artifactStage struct {
	dir   string
	files []store.ArtifactFile
	paths map[string]bool
	size  int64
}

type ArtifactDetails struct {
	Title       string `query:"title" doc:"Defaults to the name for a new artifact; empty keeps the current one."`
	Description string `query:"description" doc:"Empty keeps the current one."`
	Note        string `query:"note" doc:"What changed in this version."`
	Commit      string `query:"commit" doc:"Commit this version is for; defaults to the pull request's head."`
	Database    bool   `query:"database" doc:"Turns on the artifact's database; false keeps it as it is."`
}

type publishArtifactInput struct {
	ArtifactDetails
	Repo string `query:"repo" doc:"owner/name; empty for an artifact outside any repository."`
	Pull int64  `query:"pull" minimum:"0" doc:"Pull request number; needs repo and name."`
	Name string `query:"name" doc:"Publishing a name again on the same pull request adds a version."`
}

type importArtifactVersionInput struct {
	ID     string `path:"id" pattern:"^art[0-9a-z]{12}$"`
	Number int64  `path:"number" minimum:"1"`

	Title          string    `query:"title" required:"true"`
	Description    string    `query:"description"`
	Pinned         bool      `query:"pinned"`
	Created        time.Time `query:"created" required:"true"`
	Updated        time.Time `query:"updated" required:"true"`
	VersionID      string    `query:"version_id" required:"true" pattern:"^art[0-9a-z]{12}$"`
	VersionCreated time.Time `query:"version_created" required:"true"`
	Note           string    `query:"note"`
}

type ArtifactPath struct {
	ID string `path:"id"`
}

type addArtifactVersionInput struct {
	ArtifactPath
	ArtifactDetails
}

type listArtifactsInput struct {
	Repo string `query:"repo" doc:"Only this repository's artifacts, as owner/name."`
	Pull int64  `query:"pull" doc:"Only this pull request's artifacts; needs repo."`
}

type editArtifactRequest struct {
	Title       *string `json:"title,omitzero"`
	Description *string `json:"description,omitzero"`
	Pinned      *bool   `json:"pinned,omitzero" doc:"Pinned artifacts are listed first."`
	Database    *bool   `json:"database,omitzero" doc:"Turning it off keeps the documents, out of reach."`
}

type editArtifactInput struct {
	ArtifactPath
	Body editArtifactRequest
}

type artifactVersionInput struct {
	ArtifactPath
	Number int64 `path:"number" minimum:"1"`
}

func parseArtifactsURL(value string) (*url.URL, error) {
	if value == "" {
		return nil, nil
	}
	parsed, err := url.Parse(value)
	if err != nil || parsed.Scheme != "http" && parsed.Scheme != "https" || parsed.Hostname() == "" ||
		strings.Trim(parsed.Path, "/") != "" {
		return nil, fmt.Errorf("--artifacts-url %q: want an origin, such as https://artifacts.example.com", value)
	}
	return parsed, nil
}

func artifactFilePath(hash string) string {
	return "/lyra/artifact-files/" + hash[:2] + "/" + hash
}

func (s *Server) artifactHostURL(id string) string {
	if s.artifactsURL == nil {
		return ""
	}
	return s.artifactsURL.Scheme + "://" + id + "." + s.artifactsURL.Host + "/"
}

func (s *Server) artifactLinks(r *http.Request, artifact store.Artifact) store.Artifact {
	artifact.LyraURL = baseURL(r) + "/artifacts/" + artifact.ID
	artifact.URL = s.artifactHostURL(artifact.ID)
	for index := range artifact.Versions {
		artifact.Versions[index].URL = s.artifactHostURL(artifact.Versions[index].ID)
	}
	return artifact
}

func (s *Server) lookupArtifact(r *http.Request, scope, id string) (store.Artifact, error) {
	artifact, err := s.store.Artifact(r.Context(), id)
	if err != nil {
		return artifact, missing(err, "artifact not found")
	}
	if !identityFrom(r).can(scope, artifact.Repo) {
		return artifact, forbidden("token lacks " + scope + " access to artifact " + id)
	}
	return artifact, nil
}

func (s *Server) handleListArtifacts(r *http.Request, input *listArtifactsInput) (*body[[]store.Artifact], error) {
	if input.Pull != 0 && input.Repo == "" {
		return nil, badRequest("pull needs repo")
	}
	if input.Repo != "" {
		if _, err := s.lookupRepo(r, scopeRead, input.Repo); err != nil {
			return nil, err
		}
	}
	artifacts, err := s.store.Artifacts(r.Context())
	if err != nil {
		return nil, err
	}
	listed := []store.Artifact{}
	for _, artifact := range artifacts {
		if input.Repo != "" && artifact.Repo != input.Repo || input.Pull != 0 && artifact.Pull != input.Pull ||
			!identityFrom(r).can(scopeRead, artifact.Repo) {
			continue
		}
		listed = append(listed, s.artifactLinks(r, artifact))
	}
	return reply(listed)
}

func (s *Server) handleGetArtifact(r *http.Request, input *ArtifactPath) (*body[store.Artifact], error) {
	artifact, err := s.lookupArtifact(r, scopeRead, input.ID)
	if err != nil {
		return nil, err
	}
	return reply(s.artifactLinks(r, artifact))
}

func (s *Server) handlePublishArtifact(w http.ResponseWriter, r *http.Request, input *publishArtifactInput) error {
	artifact := store.Artifact{Repo: input.Repo, Pull: input.Pull, Name: input.Name}
	commit := input.Commit
	switch {
	case input.Pull != 0 && (input.Repo == "" || !validAssetName(input.Name)):
		return badRequest("an artifact of a pull request needs repo, and a name of 1 to 255 characters " +
			"with no slashes, control characters or surrounding spaces")
	case input.Pull == 0 && input.Name != "":
		return badRequest("name needs pull")
	case input.Repo == "" && !identityFrom(r).can(scopeWrite, ""):
		return forbidden("only unrestricted tokens can publish artifacts outside a repository")
	case input.Repo != "":
		if _, err := s.lookupRepo(r, scopeWrite, input.Repo); err != nil {
			return err
		}
	}
	if input.Pull != 0 {
		pull, err := s.store.Pull(r.Context(), input.Repo, input.Pull)
		if err != nil {
			return missing(err, "pull request not found")
		}
		if commit == "" {
			commit = pull.HeadSHA
		}
	}
	return s.publishArtifact(w, r, artifact, input.ArtifactDetails, commit)
}

func (s *Server) handleAddArtifactVersion(
	w http.ResponseWriter,
	r *http.Request,
	input *addArtifactVersionInput,
) error {
	artifact, err := s.lookupArtifact(r, scopeWrite, input.ID)
	if err != nil {
		return err
	}
	commit := input.Commit
	if commit == "" && artifact.Pull != 0 {
		pull, err := s.store.Pull(r.Context(), artifact.Repo, artifact.Pull)
		if err != nil {
			return missing(err, "pull request not found")
		}
		commit = pull.HeadSHA
	}
	return s.publishArtifact(w, r, artifact, input.ArtifactDetails, commit)
}

func (s *Server) publishArtifact(
	w http.ResponseWriter,
	r *http.Request,
	artifact store.Artifact,
	details ArtifactDetails,
	commit string,
) error {
	ctx := r.Context()
	if s.artifactsURL == nil {
		return conflict("artifacts are off; start the server with --artifacts-listen and --artifacts-url")
	}
	artifact.Title = strings.TrimSpace(details.Title)
	if artifact.Title != "" || artifact.ID == "" && artifact.Name == "" {
		if err := checkText(&artifact.Title, nil); err != nil {
			return err
		}
	}
	artifact.Description = details.Description
	artifact.Database = details.Database
	for _, text := range []string{details.Description, details.Note} {
		if err := checkText(nil, &text); err != nil {
			return err
		}
	}
	if commit != "" {
		if artifact.Repo == "" {
			return badRequest("commit needs an artifact of a repository")
		}
		resolved, err := s.git.ResolveCommit(ctx, s.repoDir(artifact.Repo), commit)
		if err != nil {
			return badRequest("commit " + commit + " not found in " + artifact.Repo)
		}
		commit = resolved
	}
	version := store.ArtifactVersion{Commit: commit, Note: details.Note}
	published, eventID, err := s.receiveArtifact(r, artifact, version)
	if err != nil {
		return missing(err, "artifact not found")
	}
	return writeJSON(w, http.StatusCreated, artifactWrite{Artifact: s.artifactLinks(r, published), EventID: eventID})
}

func (s *Server) handleImportArtifactVersion(
	w http.ResponseWriter,
	r *http.Request,
	input *importArtifactVersionInput,
) error {
	if !identityFrom(r).can(scopeAdmin, "") {
		return forbidden("only unrestricted admin tokens can import artifacts")
	}
	if s.artifactsURL == nil {
		return conflict("artifacts are off; start the server with --artifacts-listen and --artifacts-url")
	}
	for _, text := range []string{input.Description, input.Note} {
		if err := checkText(&input.Title, &text); err != nil {
			return err
		}
	}
	artifact := store.Artifact{
		ID:          input.ID,
		Title:       input.Title,
		Description: input.Description,
		Pinned:      input.Pinned,
		CreatedAt:   input.Created.UTC(),
		UpdatedAt:   input.Updated.UTC(),
	}
	version := store.ArtifactVersion{
		ID:        input.VersionID,
		Number:    input.Number,
		Note:      input.Note,
		CreatedAt: input.VersionCreated.UTC(),
	}
	imported, _, err := s.receiveArtifact(r, artifact, version)
	if errors.Is(err, store.ErrExists) {
		return conflict(fmt.Sprintf("version %d of artifact %s already exists", input.Number, input.ID))
	}
	if err != nil {
		return err
	}
	return writeJSON(w, http.StatusCreated, s.artifactLinks(r, imported))
}

func (s *Server) receiveArtifact(
	r *http.Request,
	artifact store.Artifact,
	version store.ArtifactVersion,
) (store.Artifact, int64, error) {
	stage, err := s.stageArtifact(r)
	if err != nil {
		return artifact, 0, err
	}
	defer os.RemoveAll(stage.dir)
	stored, eventID, err := s.storeArtifact(r.Context(), identityFrom(r).actor, artifact, version, stage)
	if err != nil {
		hashes := []string{}
		for _, file := range stage.files {
			hashes = append(hashes, file.SHA256)
		}
		s.deleteUnusedArtifactFiles(r.Context(), hashes)
	}
	return stored, eventID, err
}

func (s *Server) storeArtifact(
	ctx context.Context,
	actor store.Actor,
	artifact store.Artifact,
	version store.ArtifactVersion,
	stage *artifactStage,
) (store.Artifact, int64, error) {
	s.artifactFiles.RLock()
	defer s.artifactFiles.RUnlock()
	for index, file := range stage.files {
		target := artifactFilePath(file.SHA256)
		if _, err := s.storage.Stat(ctx, target); err == nil {
			continue
		}
		source, err := os.Open(stage.source(index))
		if err != nil {
			return artifact, 0, err
		}
		_, _, err = s.storeObject(ctx, target, source)
		source.Close()
		if err != nil {
			return artifact, 0, err
		}
	}
	if version.ID != "" {
		imported, err := s.store.ImportArtifactVersion(ctx, actor, artifact, version, stage.files)
		return imported, 0, err
	}
	return s.store.PublishArtifact(ctx, actor, artifact, version, stage.files)
}

func (s *Server) stageArtifact(r *http.Request) (*artifactStage, error) {
	contentType, _, err := mime.ParseMediaType(r.Header.Get("Content-Type"))
	if err != nil || contentType != "text/html" && contentType != "application/gzip" {
		return nil, badRequest("send an HTML page as text/html, or a gzipped tar with index.html at its root " +
			"as application/gzip")
	}
	dir, err := os.MkdirTemp(filepath.Join(s.config.DataDir, "tmp"), "artifact-")
	if err != nil {
		return nil, err
	}
	stage := &artifactStage{dir: dir, paths: map[string]bool{}}
	if contentType == "text/html" {
		err = stage.add(artifactIndex, r.Body)
	} else {
		err = stage.unpack(r.Body)
	}
	if err == nil && !stage.paths[artifactIndex] {
		err = badRequest("the archive has no index.html at its root")
	}
	if err != nil {
		os.RemoveAll(dir)
		return nil, err
	}
	return stage, nil
}

func (stage *artifactStage) source(index int) string {
	return filepath.Join(stage.dir, strconv.Itoa(index))
}

func (stage *artifactStage) unpack(content io.Reader) error {
	compressed, err := gzip.NewReader(content)
	if err != nil {
		return badRequest("archive: " + err.Error())
	}
	archive := tar.NewReader(compressed)
	for range maxArtifactFiles {
		header, err := archive.Next()
		if errors.Is(err, io.EOF) {
			return nil
		}
		if err != nil {
			return badRequest("archive: " + err.Error())
		}
		if header.Typeflag != tar.TypeReg {
			continue
		}
		name := path.Clean(header.Name)
		if !fs.ValidPath(name) || strings.Contains(name, `\`) {
			return badRequest("archive: " + strconv.Quote(header.Name) + " is outside the archive's root")
		}
		if strings.HasPrefix(name, artifactReserved) {
			return badRequest("archive: " + name + ": " + artifactReserved + " is reserved for the page SDK")
		}
		if stage.paths[name] {
			return badRequest("archive: " + name + " is there twice")
		}
		if err := stage.add(name, archive); err != nil {
			return err
		}
	}
	return badRequest(fmt.Sprintf("an artifact holds at most %d files", maxArtifactFiles))
}

func (stage *artifactStage) add(name string, content io.Reader) error {
	target, err := os.Create(stage.source(len(stage.files)))
	if err != nil {
		return err
	}
	defer target.Close()
	hash := sha256.New()
	limited := io.LimitReader(content, maxArtifactSize-stage.size+1)
	size, err := io.Copy(io.MultiWriter(target, hash), limited)
	if err != nil {
		return badRequest("upload: " + err.Error())
	}
	stage.size += size
	if stage.size > maxArtifactSize {
		return badRequest("an artifact holds at most 100 MiB")
	}
	stage.paths[name] = true
	stage.files = append(stage.files, store.ArtifactFile{
		Path:   name,
		Size:   size,
		SHA256: hex.EncodeToString(hash.Sum(nil)),
	})
	return target.Close()
}

func (s *Server) deleteUnusedArtifactFiles(ctx context.Context, hashes []string) {
	s.artifactFiles.Lock()
	defer s.artifactFiles.Unlock()
	for _, hash := range hashes {
		used, err := s.store.ArtifactHashUsed(ctx, hash)
		if err == nil && !used {
			err = s.storage.Delete(ctx, artifactFilePath(hash))
		}
		if _, absent := errors.AsType[driver.PathNotFoundError](err); err != nil && !absent {
			slog.Error("delete artifact file", "sha256", hash, "error", err)
		}
	}
}

func (s *Server) handleEditArtifact(r *http.Request, input *editArtifactInput) (*body[artifactWrite], error) {
	artifact, err := s.lookupArtifact(r, scopeWrite, input.ID)
	if err != nil {
		return nil, err
	}
	if input.Body.Title != nil {
		artifact.Title = *input.Body.Title
	}
	if input.Body.Description != nil {
		artifact.Description = *input.Body.Description
	}
	if input.Body.Pinned != nil {
		artifact.Pinned = *input.Body.Pinned
	}
	if input.Body.Database != nil {
		artifact.Database = *input.Body.Database
	}
	if err := checkText(&artifact.Title, &artifact.Description); err != nil {
		return nil, err
	}
	edited, eventID, err := s.store.EditArtifact(r.Context(), identityFrom(r).actor, artifact)
	if err != nil {
		return nil, missing(err, "artifact not found")
	}
	return reply(artifactWrite{Artifact: s.artifactLinks(r, edited), EventID: eventID})
}

func (s *Server) handleDeleteArtifact(r *http.Request, input *ArtifactPath) (*body[deletedWithEvent], error) {
	return s.deleteArtifact(r, input.ID, 0)
}

func (s *Server) handleDeleteArtifactVersion(
	r *http.Request,
	input *artifactVersionInput,
) (*body[deletedWithEvent], error) {
	return s.deleteArtifact(r, input.ID, input.Number)
}

func (s *Server) deleteArtifact(r *http.Request, id string, version int64) (*body[deletedWithEvent], error) {
	artifact, err := s.lookupArtifact(r, scopeWrite, id)
	if err != nil {
		return nil, err
	}
	hashes, eventID, err := s.store.DeleteArtifact(r.Context(), identityFrom(r).actor, artifact, version)
	if err != nil {
		return nil, invalidAsConflict(missing(err, "artifact version not found"))
	}
	s.deleteUnusedArtifactFiles(r.Context(), hashes)
	deleted := artifact.ID
	if version != 0 {
		deleted += " version " + strconv.FormatInt(version, 10)
	}
	return reply(deletedWithEvent{Deleted: deleted, EventID: eventID})
}

func (s *Server) ArtifactsHandler() http.Handler {
	pageAPI := s.artifactPageAPI()
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		if strings.HasPrefix(r.URL.Path, "/"+artifactReserved) {
			pageAPI.ServeHTTP(w, r)
			return
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead {
			http.Error(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		if r.URL.Path == "/healthz" && s.artifactLabel(r) == "" {
			w.Write([]byte("ok\n"))
			return
		}
		err := s.serveArtifactPage(w, r)
		if errors.Is(err, store.ErrNotFound) {
			http.Error(w, "404 page not found", http.StatusNotFound)
			return
		}
		if err != nil {
			slog.Error("serve artifact", "host", r.Host, "path", r.URL.Path, "error", err)
			http.Error(w, "storage error", http.StatusInternalServerError)
		}
	})
}

func (s *Server) artifactLabel(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.Host)
	if err != nil {
		host = r.Host
	}
	label, found := strings.CutSuffix(strings.ToLower(host), "."+strings.ToLower(s.artifactsURL.Hostname()))
	if !found {
		return ""
	}
	return label
}

func (s *Server) serveArtifactPage(w http.ResponseWriter, r *http.Request) error {
	label := s.artifactLabel(r)
	id, linked := strings.CutPrefix(r.URL.Path, "/a/")
	linked = linked && label == ""
	if linked {
		label = id
	}
	if label == "" {
		return store.ErrNotFound
	}
	version, err := s.store.ServedArtifactVersion(r.Context(), label)
	if err != nil {
		return err
	}
	if linked {
		http.Redirect(w, r, s.artifactHostURL(label), http.StatusFound)
		return nil
	}
	cache := "no-cache"
	if version.ID == label {
		cache = "public, max-age=31536000, immutable"
	}
	w.Header().Set("Cache-Control", cache)
	name := strings.TrimPrefix(path.Clean("/"+r.URL.Path), "/")
	candidates := []string{name, name + ".html"}
	if strings.HasSuffix(r.URL.Path, "/") {
		candidates = []string{path.Join(name, artifactIndex)}
	}
	for _, candidate := range candidates {
		file, err := s.store.ArtifactFile(r.Context(), version.ID, candidate)
		if err == nil {
			s.serveArtifactFile(w, r, version, file)
			return nil
		}
		if !errors.Is(err, store.ErrNotFound) {
			return err
		}
	}
	if !strings.HasSuffix(r.URL.Path, "/") {
		if _, err := s.store.ArtifactFile(r.Context(), version.ID, path.Join(name, artifactIndex)); err == nil {
			target := url.URL{Path: "/" + name + "/", RawQuery: r.URL.RawQuery}
			http.Redirect(w, r, target.String(), http.StatusMovedPermanently)
			return nil
		}
	}
	file, err := s.store.ArtifactFile(r.Context(), version.ID, "404.html")
	if err != nil {
		return err
	}
	content, err := s.storage.GetContent(r.Context(), artifactFilePath(file.SHA256))
	if err != nil {
		return err
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.WriteHeader(http.StatusNotFound)
	_, err = w.Write(content)
	return err
}

func (s *Server) serveArtifactFile(
	w http.ResponseWriter,
	r *http.Request,
	version store.ArtifactVersion,
	file store.ArtifactFile,
) {
	w.Header().Set("ETag", `"`+file.SHA256+`"`)
	content := &storageFile{
		ctx:     r.Context(),
		storage: s.storage,
		path:    artifactFilePath(file.SHA256),
		size:    file.Size,
	}
	defer content.Close()
	http.ServeContent(w, r, file.Path, version.CreatedAt, content)
}
