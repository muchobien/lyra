-- +goose Up
CREATE TABLE artifact_messages (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	comment_id INTEGER NOT NULL UNIQUE REFERENCES artifact_comments (id) ON DELETE CASCADE,
	machine TEXT NOT NULL,
	chat TEXT NOT NULL,
	state TEXT NOT NULL,
	reason TEXT NOT NULL DEFAULT '',
	answer_event INTEGER NOT NULL DEFAULT 0,
	created_at DATETIME NOT NULL,
	expires_at DATETIME NOT NULL
);

-- +goose Down
DROP TABLE artifact_messages;
