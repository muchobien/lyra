-- +goose Up
CREATE TABLE chats (
	machine TEXT NOT NULL,
	id TEXT NOT NULL,
	state TEXT NOT NULL,
	message TEXT NOT NULL,
	updated_at DATETIME NOT NULL,
	PRIMARY KEY (machine, id)
);

-- +goose Down
DROP TABLE chats;
