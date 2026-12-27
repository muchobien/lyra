-- +goose Up
ALTER TABLE machines ADD COLUMN inbox TEXT NOT NULL DEFAULT '';
ALTER TABLE machines ADD COLUMN repos TEXT NOT NULL DEFAULT '[]';

-- +goose Down
ALTER TABLE machines DROP COLUMN repos;
ALTER TABLE machines DROP COLUMN inbox;
