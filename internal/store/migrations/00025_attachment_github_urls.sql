-- +goose Up
ALTER TABLE attachments ADD COLUMN github_url TEXT NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE attachments DROP COLUMN github_url;
