-- +goose Up
CREATE TABLE promotions (
	id INTEGER PRIMARY KEY,
	repo TEXT NOT NULL REFERENCES repos (name) ON DELETE CASCADE,
	pull INTEGER NOT NULL DEFAULT 0,
	source TEXT NOT NULL,
	source_sha TEXT NOT NULL,
	mode TEXT NOT NULL,
	base TEXT NOT NULL,
	base_sha TEXT NOT NULL,
	commit_sha TEXT NOT NULL,
	target TEXT NOT NULL,
	title TEXT NOT NULL,
	body TEXT NOT NULL DEFAULT '',
	draft BOOLEAN NOT NULL,
	status TEXT NOT NULL,
	error TEXT NOT NULL DEFAULT '',
	github_pull INTEGER NOT NULL DEFAULT 0,
	github_url TEXT NOT NULL DEFAULT '',
	user TEXT NOT NULL,
	via TEXT NOT NULL,
	agent TEXT NOT NULL DEFAULT '',
	session TEXT NOT NULL DEFAULT '',
	created_at DATETIME NOT NULL,
	updated_at DATETIME NOT NULL
);

CREATE INDEX promotions_repo ON promotions (repo, id);

-- +goose Down
DROP TABLE promotions;
