-- +goose Up
CREATE TABLE artifacts (
	id TEXT PRIMARY KEY,
	repo TEXT REFERENCES repos (name) ON DELETE CASCADE,
	pull INTEGER NOT NULL DEFAULT 0,
	name TEXT NOT NULL DEFAULT '',
	title TEXT NOT NULL,
	description TEXT NOT NULL DEFAULT '',
	pinned BOOLEAN NOT NULL DEFAULT 0,
	created_at DATETIME NOT NULL,
	updated_at DATETIME NOT NULL
);

CREATE UNIQUE INDEX artifacts_pull_name ON artifacts (repo, pull, name) WHERE pull != 0;

CREATE TABLE artifact_versions (
	id TEXT PRIMARY KEY,
	artifact_id TEXT NOT NULL REFERENCES artifacts (id) ON DELETE CASCADE,
	number INTEGER NOT NULL,
	commit_sha TEXT NOT NULL DEFAULT '',
	note TEXT NOT NULL DEFAULT '',
	size INTEGER NOT NULL,
	files INTEGER NOT NULL,
	user TEXT NOT NULL,
	via TEXT NOT NULL,
	agent TEXT NOT NULL DEFAULT '',
	session TEXT NOT NULL DEFAULT '',
	machine TEXT NOT NULL DEFAULT '',
	created_at DATETIME NOT NULL,
	UNIQUE (artifact_id, number)
);

CREATE TABLE artifact_files (
	version_id TEXT NOT NULL REFERENCES artifact_versions (id) ON DELETE CASCADE,
	path TEXT NOT NULL,
	size INTEGER NOT NULL,
	sha256 TEXT NOT NULL,
	PRIMARY KEY (version_id, path)
);

CREATE INDEX artifact_files_sha256 ON artifact_files (sha256);

-- +goose Down
DROP TABLE artifact_files;
DROP TABLE artifact_versions;
DROP TABLE artifacts;
