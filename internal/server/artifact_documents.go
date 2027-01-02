package server

import (
	"encoding/json/jsontext"
	"errors"
	"net/http"

	"github.com/muchobien/lyra/internal/store"
)

type DocumentPath struct {
	ArtifactPath
	Collection string `path:"collection" pattern:"^[A-Za-z0-9_-]{1,128}$"`
	Document   string `path:"document" pattern:"^[A-Za-z0-9_-]{1,128}$"`
}

type listDocumentsInput struct {
	ArtifactPath
	Collection string `query:"collection" doc:"Only this collection's documents."`
}

type documentRequest struct {
	Data     map[string]jsontext.Value `json:"data"`
	Revision *int64                    `json:"revision,omitzero" minimum:"0" doc:"Write only over this one; 0 creates."`
}

type documentInput struct {
	DocumentPath
	Body documentRequest
}

type deleteDocumentInput struct {
	DocumentPath
	Revision int64 `query:"revision" minimum:"1" doc:"Refuse the deletion (409) unless the document has this revision."`
}

func (s *Server) lookupArtifactDatabase(r *http.Request, scope, id string) error {
	artifact, err := s.lookupArtifact(r, scope, id)
	if err != nil {
		return err
	}
	if !artifact.Database {
		return conflict("artifact " + id + " has no database; turn it on by publishing or editing it with database")
	}
	return nil
}

func documentError(err error) error {
	if errors.Is(err, store.ErrRevision) {
		return conflict(err.Error())
	}
	return missing(err, "document not found")
}

func (s *Server) handleListDocuments(
	r *http.Request,
	input *listDocumentsInput,
) (*body[[]store.ArtifactDocument], error) {
	if err := s.lookupArtifactDatabase(r, scopeRead, input.ID); err != nil {
		return nil, err
	}
	documents, err := s.store.ArtifactDocuments(r.Context(), input.ID, input.Collection)
	if err != nil {
		return nil, err
	}
	return reply(documents)
}

func (s *Server) handleGetDocument(r *http.Request, input *DocumentPath) (*body[store.ArtifactDocument], error) {
	if err := s.lookupArtifactDatabase(r, scopeRead, input.ID); err != nil {
		return nil, err
	}
	document, err := s.store.ArtifactDocument(r.Context(), input.ID, input.Collection, input.Document)
	if err != nil {
		return nil, documentError(err)
	}
	return reply(document)
}

func (s *Server) handleSetDocument(r *http.Request, input *documentInput) (*body[store.ArtifactDocument], error) {
	return s.writeDocument(r, input, false)
}

func (s *Server) handleUpdateDocument(r *http.Request, input *documentInput) (*body[store.ArtifactDocument], error) {
	return s.writeDocument(r, input, true)
}

func (s *Server) writeDocument(
	r *http.Request,
	input *documentInput,
	merge bool,
) (*body[store.ArtifactDocument], error) {
	if err := s.lookupArtifactDatabase(r, scopeWrite, input.ID); err != nil {
		return nil, err
	}
	document := store.ArtifactDocument{Collection: input.Collection, ID: input.Document, Data: input.Body.Data}
	written, err := s.store.WriteArtifactDocument(
		r.Context(), identityFrom(r).actor, input.ID, document, input.Body.Revision, merge,
	)
	if err != nil {
		return nil, documentError(err)
	}
	return reply(written)
}

func (s *Server) handleDeleteDocument(r *http.Request, input *deleteDocumentInput) (*body[deletedName], error) {
	if err := s.lookupArtifactDatabase(r, scopeWrite, input.ID); err != nil {
		return nil, err
	}
	var expected *int64
	if input.Revision != 0 {
		expected = &input.Revision
	}
	err := s.store.DeleteArtifactDocument(r.Context(), input.ID, input.Collection, input.Document, expected)
	if err != nil {
		return nil, documentError(err)
	}
	return reply(deletedName{Deleted: input.Collection + "/" + input.Document})
}
