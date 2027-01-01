-- +goose Up
ALTER TABLE artifacts ADD COLUMN database BOOLEAN NOT NULL DEFAULT 0;
ALTER TABLE artifacts ADD COLUMN data_revision INTEGER NOT NULL DEFAULT 0;

CREATE TABLE artifact_documents (
	artifact_id TEXT NOT NULL REFERENCES artifacts (id) ON DELETE CASCADE,
	collection TEXT NOT NULL,
	id TEXT NOT NULL,
	data TEXT NOT NULL,
	size INTEGER NOT NULL,
	revision INTEGER NOT NULL,
	user TEXT NOT NULL,
	via TEXT NOT NULL,
	agent TEXT NOT NULL DEFAULT '',
	session TEXT NOT NULL DEFAULT '',
	machine TEXT NOT NULL DEFAULT '',
	chat TEXT NOT NULL DEFAULT '',
	created_at DATETIME NOT NULL,
	updated_at DATETIME NOT NULL,
	PRIMARY KEY (artifact_id, collection, id)
);

-- +goose Down
DROP TABLE artifact_documents;
ALTER TABLE artifacts DROP COLUMN data_revision;
ALTER TABLE artifacts DROP COLUMN database;
