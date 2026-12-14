-- Adds the most open gyms each plan allows. Already included in schema.sql, views.sql, and seed.sql.
-- NULL means no limit. Plans not named below stay unlimited until an admin edits them.
USE vigor;
SET NAMES utf8mb4;

ALTER TABLE SubscriptionPlans
  ADD COLUMN max_gyms INT NULL AFTER monthly_price,
  ADD CONSTRAINT chk_plan_max_gyms CHECK (max_gyms >= 1);

UPDATE SubscriptionPlans SET max_gyms = 5 WHERE plan_name = 'Starter';
UPDATE SubscriptionPlans SET max_gyms = 10 WHERE plan_name = 'Municipal';
UPDATE SubscriptionPlans SET max_gyms = 15 WHERE plan_name = 'Regional';

CREATE OR REPLACE VIEW vw_municipal_subscription_summary AS
SELECT
  e.entity_id,
  e.entity_name,
  s.subscription_id,
  p.plan_name,
  p.max_gyms,
  s.subscription_status,
  s.monthly_price,
  s.start_date,
  s.end_date
FROM MunicipalEntities e
LEFT JOIN MunicipalSubscriptions s ON s.entity_id = e.entity_id
LEFT JOIN SubscriptionPlans p      ON p.plan_id = s.plan_id;

INSERT IGNORE INTO schema_migrations (version) VALUES ('008_add_plan_gym_limits');
