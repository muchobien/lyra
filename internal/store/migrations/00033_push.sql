-- +goose Up
CREATE TABLE push_state (
	id INTEGER PRIMARY KEY CHECK (id = 1),
	public_key TEXT NOT NULL,
	private_key BLOB NOT NULL,
	event_id INTEGER NOT NULL
);

CREATE TABLE push_devices (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	user TEXT NOT NULL,
	name TEXT NOT NULL,
	endpoint TEXT NOT NULL UNIQUE,
	p256dh TEXT NOT NULL,
	auth TEXT NOT NULL,
	repos TEXT NOT NULL,
	events TEXT NOT NULL,
	created_at DATETIME NOT NULL,
	sent_at DATETIME,
	error TEXT NOT NULL DEFAULT ''
);

-- +goose Down
DROP TABLE push_devices;
DROP TABLE push_state;
