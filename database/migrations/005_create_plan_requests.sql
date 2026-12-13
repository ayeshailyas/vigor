-- Adds PlanRequests. Already included in schema.sql, so a fresh local setup does not need this file.
USE vigor;

-- A city asking to start a plan, sent from the public For Cities page.
-- entity_id is set when an admin approves it: the municipality that was created or matched.
CREATE TABLE IF NOT EXISTS PlanRequests (
  plan_request_id INT          NOT NULL AUTO_INCREMENT,
  plan_id         INT          NOT NULL,
  entity_id       INT          NULL,
  city_name       VARCHAR(150) NOT NULL,
  contact_name    VARCHAR(200) NOT NULL,
  contact_email   VARCHAR(255) NOT NULL,
  contact_phone   VARCHAR(30)  NULL,
  message         TEXT         NULL,
  request_status  VARCHAR(30)  NOT NULL DEFAULT 'Pending',
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (plan_request_id),
  KEY idx_plan_requests_status_created (request_status, created_at),
  CONSTRAINT fk_plan_requests_plan
    FOREIGN KEY (plan_id) REFERENCES SubscriptionPlans (plan_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_plan_requests_entity
    FOREIGN KEY (entity_id) REFERENCES MunicipalEntities (entity_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_plan_request_status CHECK (request_status IN ('Pending', 'Approved', 'Declined'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('005_create_plan_requests');
