-- +goose Up
CREATE TABLE passkeys (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	user TEXT NOT NULL,
	name TEXT NOT NULL,
	credential TEXT NOT NULL,
	created_at DATETIME NOT NULL,
	used_at DATETIME
);

CREATE TABLE item_starts (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	item_id INTEGER NOT NULL UNIQUE REFERENCES items (id) ON DELETE CASCADE,
	machine TEXT NOT NULL,
	reason TEXT NOT NULL DEFAULT '',
	created_at DATETIME NOT NULL,
	expires_at DATETIME NOT NULL
);

CREATE INDEX events_machine ON events (machine) WHERE machine != '';

-- +goose Down
DROP INDEX events_machine;
DROP TABLE item_starts;
DROP TABLE passkeys;
