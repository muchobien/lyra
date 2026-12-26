-- +goose Up
ALTER TABLE artifacts RENAME TO run_artifacts;

-- +goose Down
ALTER TABLE run_artifacts RENAME TO artifacts;
