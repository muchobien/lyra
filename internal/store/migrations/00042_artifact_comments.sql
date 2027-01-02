-- +goose Up
CREATE TABLE artifact_comments (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	artifact_id TEXT NOT NULL REFERENCES artifacts (id) ON DELETE CASCADE,
	version_id TEXT NOT NULL,
	version INTEGER NOT NULL,
	body TEXT NOT NULL,
	user TEXT NOT NULL,
	via TEXT NOT NULL,
	agent TEXT NOT NULL DEFAULT '',
	session TEXT NOT NULL DEFAULT '',
	machine TEXT NOT NULL DEFAULT '',
	chat TEXT NOT NULL DEFAULT '',
	created_at DATETIME NOT NULL
);

CREATE INDEX artifact_comments_artifact ON artifact_comments (artifact_id, id);

-- +goose Down
DROP TABLE artifact_comments;
