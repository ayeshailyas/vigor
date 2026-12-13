-- Adds UserSessions. Already included in schema.sql, so a fresh local setup does not need this file.
USE vigor;

-- One row per login, so each device can be signed out on its own. Stores only SHA-256
-- hashes of refresh tokens. Rows are disposable, so they go when the user goes.
CREATE TABLE IF NOT EXISTS UserSessions (
  session_id          INT       NOT NULL AUTO_INCREMENT,
  user_id             INT       NOT NULL,
  token_hash          CHAR(64)  NOT NULL,
  previous_token_hash CHAR(64)  NULL,
  created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  rotated_at          TIMESTAMP NULL,
  expires_at          TIMESTAMP NOT NULL,
  revoked_at          TIMESTAMP NULL,
  PRIMARY KEY (session_id),
  UNIQUE KEY uq_user_sessions_token (token_hash),
  KEY idx_user_sessions_previous (previous_token_hash),
  CONSTRAINT fk_user_sessions_user
    FOREIGN KEY (user_id) REFERENCES Users (user_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('006_create_user_sessions');
