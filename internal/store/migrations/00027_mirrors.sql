-- +goose Up
DROP TABLE promotions;
ALTER TABLE attachments DROP COLUMN github_url;
ALTER TABLE upstreams DROP COLUMN token;
ALTER TABLE upstreams DROP COLUMN tracked;
ALTER TABLE upstreams DROP COLUMN signing_public_key;
ALTER TABLE upstreams DROP COLUMN signer_login;
ALTER TABLE upstreams DROP COLUMN signer_name;
ALTER TABLE upstreams DROP COLUMN signer_email;
ALTER TABLE upstreams DROP COLUMN github_key_id;

-- +goose Down
ALTER TABLE upstreams ADD COLUMN github_key_id INTEGER NOT NULL DEFAULT 0;
ALTER TABLE upstreams ADD COLUMN signer_email TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN signer_name TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN signer_login TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN signing_public_key TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN tracked TEXT NOT NULL DEFAULT '[]';
ALTER TABLE upstreams ADD COLUMN token BLOB NOT NULL DEFAULT x'';
ALTER TABLE attachments ADD COLUMN github_url TEXT NOT NULL DEFAULT '';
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
	updated_at DATETIME NOT NULL,
	labels TEXT NOT NULL DEFAULT '',
	assignees TEXT NOT NULL DEFAULT '',
	reviewers TEXT NOT NULL DEFAULT ''
);
CREATE INDEX promotions_repo ON promotions (repo, id);
