-- +goose Up
ALTER TABLE upstreams ADD COLUMN signing_key BLOB;
ALTER TABLE upstreams ADD COLUMN signing_public_key TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN signer_login TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN signer_name TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN signer_email TEXT NOT NULL DEFAULT '';
ALTER TABLE upstreams ADD COLUMN github_key_id INTEGER NOT NULL DEFAULT 0;

-- +goose Down
ALTER TABLE upstreams DROP COLUMN github_key_id;
ALTER TABLE upstreams DROP COLUMN signer_email;
ALTER TABLE upstreams DROP COLUMN signer_name;
ALTER TABLE upstreams DROP COLUMN signer_login;
ALTER TABLE upstreams DROP COLUMN signing_public_key;
ALTER TABLE upstreams DROP COLUMN signing_key;
