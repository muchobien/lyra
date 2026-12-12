-- +goose Up
ALTER TABLE upstreams DROP COLUMN signing_key;

-- +goose Down
ALTER TABLE upstreams ADD COLUMN signing_key BLOB;
