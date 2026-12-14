-- Vigor schema. MySQL 8.4 LTS (8.0.16+ required for enforced CHECK constraints).
-- InnoDB, utf8mb4, UTC. Creates objects only; never drops anything.
-- Run order: schema.sql, indexes.sql, views.sql, functions.sql, then seed.sql (development only).
-- On a managed host where the database already exists and your user lacks CREATE
-- privilege, delete the CREATE DATABASE statement and select the database instead.
-- MySQL forbids CHECK constraints on columns used by a foreign key with CASCADE/SET NULL
-- actions, so Users.entity_id and MunicipalSubscriptions.entity_id use ON UPDATE RESTRICT.

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

CREATE DATABASE IF NOT EXISTS vigor
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE vigor;

CREATE TABLE MunicipalEntities (
  entity_id     INT          NOT NULL AUTO_INCREMENT,
  entity_name   VARCHAR(150) NOT NULL,
  contact_email VARCHAR(255) NULL,
  contact_phone VARCHAR(30)  NULL,
  address       VARCHAR(255) NULL,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE SubscriptionPlans (
  plan_id       INT           NOT NULL AUTO_INCREMENT,
  plan_name     VARCHAR(100)  NOT NULL,
  monthly_price DECIMAL(10,2) NOT NULL,
  max_gyms      INT           NULL, -- most open gyms allowed; NULL means no limit
  description   TEXT          NULL,
  is_active     BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (plan_id),
  UNIQUE KEY uq_subscription_plans_name (plan_name),
  CONSTRAINT chk_plan_price CHECK (monthly_price >= 0),
  CONSTRAINT chk_plan_max_gyms CHECK (max_gyms >= 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Member and Admin: entity_id NULL. Staff: entity_id required.
CREATE TABLE Users (
  user_id       INT          NOT NULL AUTO_INCREMENT,
  entity_id     INT          NULL,
  email         VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  -- Set while the password is a temporary one that the user still has to replace.
  temp_password_expires_at TIMESTAMP NULL,
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  role          VARCHAR(20)  NOT NULL,
  -- Managers are Staff who can manage their own municipality's staff accounts.
  is_manager    BOOLEAN      NOT NULL DEFAULT FALSE,
  is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_users_email (email),
  CONSTRAINT fk_users_entity
    FOREIGN KEY (entity_id) REFERENCES MunicipalEntities (entity_id)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT chk_users_manager CHECK (is_manager = FALSE OR role = 'Staff'),
  CONSTRAINT chk_users_role CHECK (role IN ('Member', 'Staff', 'Admin')),
  CONSTRAINT chk_users_role_entity CHECK (
    (role = 'Staff' AND entity_id IS NOT NULL)
    OR (role IN ('Member', 'Admin') AND entity_id IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE OutdoorGyms (
  gym_id             INT           NOT NULL AUTO_INCREMENT,
  entity_id          INT           NOT NULL,
  gym_name           VARCHAR(150)  NOT NULL,
  address            VARCHAR(255)  NOT NULL,
  latitude           DECIMAL(9,6)  NULL,
  longitude          DECIMAL(9,6)  NULL,
  accessibility_info TEXT          NULL,
  image_url          VARCHAR(500)  NULL,
  is_active          BOOLEAN       NOT NULL DEFAULT TRUE,
  created_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (gym_id),
  CONSTRAINT fk_gyms_entity
    FOREIGN KEY (entity_id) REFERENCES MunicipalEntities (entity_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_gym_latitude  CHECK (latitude  IS NULL OR (latitude  >= -90  AND latitude  <= 90)),
  CONSTRAINT chk_gym_longitude CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE EquipmentTypes (
  equipment_type_id INT          NOT NULL AUTO_INCREMENT,
  equipment_name    VARCHAR(150) NOT NULL,
  description       TEXT         NULL,
  image_url         VARCHAR(500) NULL,
  is_active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (equipment_type_id),
  UNIQUE KEY uq_equipment_types_name (equipment_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Current inventory only. Deleting a gym removes its inventory rows; history lives elsewhere.
CREATE TABLE EquipmentInventory (
  gym_id            INT         NOT NULL,
  equipment_type_id INT         NOT NULL,
  quantity          INT         NOT NULL DEFAULT 1,
  condition_status  VARCHAR(30) NOT NULL,
  last_updated      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (gym_id, equipment_type_id),
  CONSTRAINT fk_inventory_gym
    FOREIGN KEY (gym_id) REFERENCES OutdoorGyms (gym_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_equipment
    FOREIGN KEY (equipment_type_id) REFERENCES EquipmentTypes (equipment_type_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_inventory_quantity  CHECK (quantity >= 0),
  CONSTRAINT chk_inventory_condition CHECK (condition_status IN ('Good', 'Fair', 'Poor', 'Needs Repair'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One review per user per gym; an edit updates the same row.
CREATE TABLE Reviews (
  review_id  INT       NOT NULL AUTO_INCREMENT,
  user_id    INT       NOT NULL,
  gym_id     INT       NOT NULL,
  rating     INT       NOT NULL,
  comment    TEXT      NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (review_id),
  UNIQUE KEY uq_reviews_user_gym (user_id, gym_id),
  CONSTRAINT fk_reviews_user
    FOREIGN KEY (user_id) REFERENCES Users (user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reviews_gym
    FOREIGN KEY (gym_id) REFERENCES OutdoorGyms (gym_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- resolved_at is set only while the status is Resolved; reopening a request clears it.
CREATE TABLE MaintenanceRequests (
  request_id        INT         NOT NULL AUTO_INCREMENT,
  gym_id            INT         NOT NULL,
  user_id           INT         NOT NULL,
  equipment_type_id INT         NULL,
  description       TEXT        NOT NULL,
  request_status    VARCHAR(30) NOT NULL DEFAULT 'Pending',
  status_notes      TEXT        NULL,
  submitted_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  resolved_at       TIMESTAMP   NULL,
  PRIMARY KEY (request_id),
  CONSTRAINT fk_requests_gym
    FOREIGN KEY (gym_id) REFERENCES OutdoorGyms (gym_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_requests_user
    FOREIGN KEY (user_id) REFERENCES Users (user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_requests_equipment
    FOREIGN KEY (equipment_type_id) REFERENCES EquipmentTypes (equipment_type_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_request_status CHECK (
    request_status IN ('Pending', 'In Progress', 'Resolved', 'Rejected', 'Cancelled')
  ),
  CONSTRAINT chk_request_resolved_at CHECK (
    (request_status = 'Resolved' AND resolved_at IS NOT NULL)
    OR (request_status <> 'Resolved' AND resolved_at IS NULL)
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- monthly_price is the price agreed at purchase, not the live plan price.
-- active_entity_id is non-NULL only for Active rows; its unique key allows one Active subscription per municipality.
CREATE TABLE MunicipalSubscriptions (
  subscription_id     INT           NOT NULL AUTO_INCREMENT,
  entity_id           INT           NOT NULL,
  plan_id             INT           NOT NULL,
  monthly_price       DECIMAL(10,2) NOT NULL,
  start_date          DATE          NOT NULL,
  end_date            DATE          NULL,
  subscription_status VARCHAR(30)   NOT NULL,
  created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  active_entity_id    INT GENERATED ALWAYS AS (
                        CASE WHEN subscription_status = 'Active' THEN entity_id ELSE NULL END
                      ) VIRTUAL,
  PRIMARY KEY (subscription_id),
  UNIQUE KEY uq_one_active_subscription (active_entity_id),
  CONSTRAINT fk_subscriptions_entity
    FOREIGN KEY (entity_id) REFERENCES MunicipalEntities (entity_id)
    ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT fk_subscriptions_plan
    FOREIGN KEY (plan_id) REFERENCES SubscriptionPlans (plan_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_subscription_price  CHECK (monthly_price >= 0),
  CONSTRAINT chk_subscription_status CHECK (
    subscription_status IN ('Pending', 'Active', 'Cancelled', 'Expired', 'Suspended')
  ),
  CONSTRAINT chk_subscription_dates CHECK (end_date IS NULL OR end_date >= start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Provider references only. Never store card numbers or CVVs.
CREATE TABLE Payments (
  payment_id            INT           NOT NULL AUTO_INCREMENT,
  subscription_id       INT           NOT NULL,
  amount                DECIMAL(10,2) NOT NULL,
  currency              CHAR(3)       NOT NULL DEFAULT 'USD',
  payment_date          TIMESTAMP     NULL,
  payment_status        VARCHAR(30)   NOT NULL,
  transaction_reference VARCHAR(255)  NULL,
  billing_period_start  DATE          NULL,
  billing_period_end    DATE          NULL,
  created_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),
  UNIQUE KEY uq_payments_reference (transaction_reference),
  CONSTRAINT fk_payments_subscription
    FOREIGN KEY (subscription_id) REFERENCES MunicipalSubscriptions (subscription_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_payment_amount   CHECK (amount >= 0),
  CONSTRAINT chk_payment_currency CHECK (currency IN ('USD', 'CAD', 'EUR')),
  CONSTRAINT chk_payment_status   CHECK (payment_status IN ('Pending', 'Successful', 'Failed', 'Refunded')),
  CONSTRAINT chk_payment_success_date CHECK (
    payment_status <> 'Successful' OR payment_date IS NOT NULL
  ),
  CONSTRAINT chk_payment_period CHECK (
    billing_period_end IS NULL OR billing_period_start IS NULL OR billing_period_end >= billing_period_start
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Bonus feature.
CREATE TABLE Checkins (
  checkin_id    INT       NOT NULL AUTO_INCREMENT,
  user_id       INT       NOT NULL,
  gym_id        INT       NOT NULL,
  checked_in_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (checkin_id),
  CONSTRAINT fk_checkins_user
    FOREIGN KEY (user_id) REFERENCES Users (user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_checkins_gym
    FOREIGN KEY (gym_id) REFERENCES OutdoorGyms (gym_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- History of a maintenance request: status changes by staff, and notes from members, which
-- keep the status the same (previous_status is NULL only for a first recorded status).
CREATE TABLE MaintenanceUpdates (
  update_id       INT         NOT NULL AUTO_INCREMENT,
  request_id      INT         NOT NULL,
  user_id         INT         NOT NULL,
  previous_status VARCHAR(30) NULL,
  new_status      VARCHAR(30) NOT NULL,
  status_notes    TEXT        NULL,
  created_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (update_id),
  CONSTRAINT fk_updates_request
    FOREIGN KEY (request_id) REFERENCES MaintenanceRequests (request_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_updates_user
    FOREIGN KEY (user_id) REFERENCES Users (user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_update_previous_status CHECK (
    previous_status IS NULL
    OR previous_status IN ('Pending', 'In Progress', 'Resolved', 'Rejected', 'Cancelled')
  ),
  CONSTRAINT chk_update_new_status CHECK (
    new_status IN ('Pending', 'In Progress', 'Resolved', 'Rejected', 'Cancelled')
  )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- One row per login, so each device can be signed out on its own. Stores only SHA-256
-- hashes of refresh tokens. Rows are disposable, so they go when the user goes.
CREATE TABLE UserSessions (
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

-- A city asking to start a plan, sent from the public For Cities page.
-- entity_id is set when an admin approves it: the municipality that was created or matched.
CREATE TABLE PlanRequests (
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

CREATE TABLE schema_migrations (
  version    VARCHAR(64) NOT NULL,
  applied_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Migrations whose changes are already part of this file.
INSERT IGNORE INTO schema_migrations (version) VALUES
('001_create_initial_tables'),
('005_create_plan_requests'),
('006_create_user_sessions'),
('007_add_account_management'),
('008_add_plan_gym_limits'),
('009_start_prepaid_billing');
