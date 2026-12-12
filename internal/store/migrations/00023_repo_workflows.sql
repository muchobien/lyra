-- +goose Up
ALTER TABLE repos ADD COLUMN workflows BOOLEAN NOT NULL DEFAULT 1;

-- +goose Down
ALTER TABLE repos DROP COLUMN workflows;
