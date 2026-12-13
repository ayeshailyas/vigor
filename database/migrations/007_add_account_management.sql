-- Adds city managers and temporary passwords. Already included in schema.sql.
-- Existing staff start as regular employees; an admin chooses each city's managers.
USE vigor;
SET NAMES utf8mb4;

ALTER TABLE Users
  ADD COLUMN is_manager BOOLEAN NOT NULL DEFAULT FALSE AFTER role,
  ADD COLUMN temp_password_expires_at TIMESTAMP NULL AFTER password_hash,
  ADD CONSTRAINT chk_users_manager CHECK (is_manager = FALSE OR role = 'Staff');

INSERT IGNORE INTO schema_migrations (version) VALUES ('007_add_account_management');
