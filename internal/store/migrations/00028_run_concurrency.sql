-- +goose Up
ALTER TABLE runs ADD COLUMN concurrency_group TEXT NOT NULL DEFAULT '';
ALTER TABLE runs ADD COLUMN cancel_in_progress BOOLEAN NOT NULL DEFAULT 0;
CREATE INDEX runs_concurrency ON runs (repo, concurrency_group) WHERE concurrency_group != '';

-- +goose Down
DROP INDEX runs_concurrency;
ALTER TABLE runs DROP COLUMN cancel_in_progress;
ALTER TABLE runs DROP COLUMN concurrency_group;
