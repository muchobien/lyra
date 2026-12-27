-- +goose Up
CREATE TABLE machines (
	name TEXT PRIMARY KEY,
	agents TEXT NOT NULL,
	seen_at DATETIME NOT NULL
);

ALTER TABLE item_starts ADD COLUMN agent TEXT NOT NULL DEFAULT '';
ALTER TABLE item_starts ADD COLUMN model TEXT NOT NULL DEFAULT '';
ALTER TABLE item_starts ADD COLUMN effort TEXT NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE item_starts DROP COLUMN effort;
ALTER TABLE item_starts DROP COLUMN model;
ALTER TABLE item_starts DROP COLUMN agent;
DROP TABLE machines;
