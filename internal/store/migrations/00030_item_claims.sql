-- +goose Up
CREATE TABLE item_claims (
	item_id INTEGER PRIMARY KEY REFERENCES items (id) ON DELETE CASCADE,
	state TEXT NOT NULL,
	note TEXT NOT NULL DEFAULT '',
	user TEXT NOT NULL,
	via TEXT NOT NULL,
	agent TEXT NOT NULL DEFAULT '',
	session TEXT NOT NULL DEFAULT '',
	machine TEXT NOT NULL DEFAULT '',
	ttl INTEGER NOT NULL,
	claimed_at DATETIME NOT NULL,
	renewed_at DATETIME NOT NULL,
	expires_at DATETIME NOT NULL,
	expired BOOLEAN NOT NULL DEFAULT 0
);

-- +goose Down
DROP TABLE item_claims;
