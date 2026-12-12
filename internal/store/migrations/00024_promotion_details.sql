-- +goose Up
ALTER TABLE promotions ADD COLUMN labels TEXT NOT NULL DEFAULT '';
ALTER TABLE promotions ADD COLUMN assignees TEXT NOT NULL DEFAULT '';
ALTER TABLE promotions ADD COLUMN reviewers TEXT NOT NULL DEFAULT '';

-- +goose Down
ALTER TABLE promotions DROP COLUMN reviewers;
ALTER TABLE promotions DROP COLUMN assignees;
ALTER TABLE promotions DROP COLUMN labels;
