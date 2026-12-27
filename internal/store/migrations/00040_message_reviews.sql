-- +goose Up
ALTER TABLE item_messages ADD COLUMN review INTEGER NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE item_messages DROP COLUMN review;
