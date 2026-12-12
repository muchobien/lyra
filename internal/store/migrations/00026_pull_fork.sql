-- +goose Up
ALTER TABLE pulls ADD COLUMN fork_sha TEXT NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE pulls DROP COLUMN fork_sha;
