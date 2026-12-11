-- +goose Up
CREATE TABLE upstreams (
	repo TEXT PRIMARY KEY REFERENCES repos (name) ON DELETE CASCADE,
	url TEXT NOT NULL,
	token BLOB NOT NULL,
	default_branch TEXT NOT NULL DEFAULT '',
	tracked TEXT NOT NULL DEFAULT '[]',
	sync_interval INTEGER NOT NULL DEFAULT 0,
	synced_at DATETIME,
	sync_error TEXT NOT NULL DEFAULT '',
	user TEXT NOT NULL,
	created_at DATETIME NOT NULL
);

-- +goose Down
DROP TABLE upstreams;
