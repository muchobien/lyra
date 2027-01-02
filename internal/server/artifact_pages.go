package server

import (
	_ "embed"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"fmt"
	"log/slog"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/muchobien/lyra/internal/store"
)

const (
	artifactReserved    = "_/"
	maxPageDocumentBody = 1 << 20
)

//go:embed artifact_sdk.js
var artifactSDK string

var documentName = regexp.MustCompile(`^[A-Za-z0-9_-]{1,128}$`)

var pageActor = store.Actor{User: "anonymous", Via: "page"}

type pageDocument struct {
	Collection string                    `json:"collection"`
	ID         string                    `json:"id"`
	Data       map[string]jsontext.Value `json:"data"`
	Revision   int64                     `json:"revision"`
	CreatedAt  time.Time                 `json:"created_at"`
	UpdatedAt  time.Time                 `json:"updated_at"`
}

func newPageDocument(document store.ArtifactDocument) pageDocument {
	return pageDocument{
		Collection: document.Collection,
		ID:         document.ID,
		Data:       document.Data,
		Revision:   document.Revision,
		CreatedAt:  document.CreatedAt,
		UpdatedAt:  document.UpdatedAt,
	}
}

func (s *Server) artifactPageAPI() http.Handler {
	document := "/_/db/{collection}/{document}"
	router := http.NewServeMux()
	router.HandleFunc("GET /_/sdk.js", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-cache")
		w.Header().Set("ETag", `"`+store.HashToken(artifactSDK)+`"`)
		http.ServeContent(w, r, "sdk.js", time.Time{}, strings.NewReader(artifactSDK))
	})
	router.HandleFunc("GET /_/events", api(s.handlePageEvents))
	router.HandleFunc("GET /_/db", api(s.handlePageDocuments))
	router.HandleFunc("GET "+document, api(s.handlePageDocument))
	router.HandleFunc("PUT "+document, api(s.handlePageWrite))
	router.HandleFunc("PATCH "+document, api(s.handlePageWrite))
	router.HandleFunc("DELETE "+document, api(s.handlePageDelete))
	return http.NewCrossOriginProtection().Handler(s.writeGate(router))
}

func (s *Server) pageDatabase(r *http.Request) (string, error) {
	label := s.artifactLabel(r)
	served, err := s.store.ServedDatabase(r.Context(), label)
	if err != nil {
		return "", missing(err, "artifact not found")
	}
	if !served.Enabled {
		return "", conflict("this artifact has no database; publish it with --database")
	}
	if isWrite(r) && served.Artifact != label {
		return "", forbidden("a version's own address can only read; open the artifact's address to write")
	}
	return served.Artifact, nil
}

func (s *Server) pageDocumentPath(r *http.Request) (artifact, collection, id string, err error) {
	collection, id = r.PathValue("collection"), r.PathValue("document")
	if !documentName.MatchString(collection) || !documentName.MatchString(id) {
		return "", "", "", badRequest("a collection and a document have names of 1 to 128 letters, digits, - and _")
	}
	artifact, err = s.pageDatabase(r)
	return artifact, collection, id, err
}

func writePageJSON(w http.ResponseWriter, value any) error {
	w.Header().Set("Cache-Control", "no-store")
	return writeJSON(w, http.StatusOK, value)
}

func (s *Server) handlePageDocuments(w http.ResponseWriter, r *http.Request) error {
	artifact, err := s.pageDatabase(r)
	if err != nil {
		return err
	}
	documents, err := s.store.ArtifactDocuments(r.Context(), artifact, r.URL.Query().Get("collection"))
	if err != nil {
		return err
	}
	listed := []pageDocument{}
	for _, document := range documents {
		listed = append(listed, newPageDocument(document))
	}
	return writePageJSON(w, listed)
}

func (s *Server) handlePageDocument(w http.ResponseWriter, r *http.Request) error {
	artifact, collection, id, err := s.pageDocumentPath(r)
	if err != nil {
		return err
	}
	document, err := s.store.ArtifactDocument(r.Context(), artifact, collection, id)
	if err != nil {
		return documentError(err)
	}
	return writePageJSON(w, newPageDocument(document))
}

func (s *Server) handlePageWrite(w http.ResponseWriter, r *http.Request) error {
	artifact, collection, id, err := s.pageDocumentPath(r)
	if err != nil {
		return err
	}
	var request documentRequest
	body := http.MaxBytesReader(w, r.Body, maxPageDocumentBody)
	if err := json.UnmarshalRead(body, &request, json.RejectUnknownMembers(true)); err != nil {
		return badRequest("request body: " + err.Error())
	}
	if request.Data == nil {
		return badRequest("data must be a JSON object")
	}
	document := store.ArtifactDocument{Collection: collection, ID: id, Data: request.Data}
	merge := r.Method == http.MethodPatch
	written, err := s.store.WriteArtifactDocument(r.Context(), pageActor, artifact, document, request.Revision, merge)
	if err != nil {
		return documentError(err)
	}
	return writePageJSON(w, newPageDocument(written))
}

func (s *Server) handlePageDelete(w http.ResponseWriter, r *http.Request) error {
	artifact, collection, id, err := s.pageDocumentPath(r)
	if err != nil {
		return err
	}
	if err := s.store.DeleteArtifactDocument(r.Context(), artifact, collection, id, nil); err != nil {
		return documentError(err)
	}
	return writePageJSON(w, deletedName{Deleted: collection + "/" + id})
}

func (s *Server) handlePageEvents(w http.ResponseWriter, r *http.Request) error {
	artifact, err := s.pageDatabase(r)
	if err != nil {
		return err
	}
	changed := s.store.Changed()
	collections, err := s.store.ArtifactCollections(r.Context(), artifact)
	if err != nil {
		return err
	}
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.WriteHeader(http.StatusOK)
	w.Write([]byte("event: ready\ndata: {}\n\n"))
	if http.NewResponseController(w).Flush() != nil {
		return nil
	}
	if err := s.streamCollections(w, r, collections, changed); err != nil && r.Context().Err() == nil {
		slog.Error("artifact event stream", "artifact", artifact, "error", err)
	}
	return nil
}

func (s *Server) streamCollections(
	w http.ResponseWriter,
	r *http.Request,
	collections map[string]store.ArtifactCollection,
	changed <-chan struct{},
) error {
	keepalive := time.NewTicker(streamKeepalive)
	defer keepalive.Stop()
	for {
		select {
		case <-r.Context().Done():
			return nil
		case <-keepalive.C:
			w.Write([]byte(": keepalive\n\n"))
		case <-changed:
			changed = s.store.Changed()
			artifact, err := s.pageDatabase(r)
			if err != nil {
				return nil
			}
			current, err := s.store.ArtifactCollections(r.Context(), artifact)
			if err != nil {
				return err
			}
			names := changedCollections(collections, current)
			collections = current
			if len(names) == 0 {
				continue
			}
			encoded, err := json.Marshal(names)
			if err != nil {
				return err
			}
			fmt.Fprintf(w, "event: change\ndata: %s\n\n", encoded)
		}
		if http.NewResponseController(w).Flush() != nil {
			return nil
		}
	}
}

func changedCollections(before, after map[string]store.ArtifactCollection) []string {
	names := []string{}
	for name, collection := range after {
		if before[name] != collection {
			names = append(names, name)
		}
	}
	for name := range before {
		if _, kept := after[name]; !kept {
			names = append(names, name)
		}
	}
	slices.Sort(names)
	return names
}
