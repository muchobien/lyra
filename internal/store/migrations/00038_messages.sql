-- +goose Up
CREATE TABLE item_messages (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	item_id INTEGER NOT NULL UNIQUE REFERENCES items (id) ON DELETE CASCADE,
	machine TEXT NOT NULL,
	chat TEXT NOT NULL,
	kind TEXT NOT NULL,
	body TEXT NOT NULL,
	state TEXT NOT NULL,
	reason TEXT NOT NULL DEFAULT '',
	created_at DATETIME NOT NULL,
	expires_at DATETIME NOT NULL
);

-- +goose Down
DROP TABLE item_messages;
