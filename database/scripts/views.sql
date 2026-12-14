-- Vigor views. Run after schema.sql.
-- Open maintenance = Pending, In Progress. Resolved = Resolved only. Rejected and Cancelled count as neither.
USE vigor;

CREATE OR REPLACE VIEW vw_gym_ratings_summary AS
SELECT
  g.gym_id,
  g.gym_name,
  ROUND(AVG(r.rating), 2) AS average_rating,
  COUNT(r.review_id)      AS total_reviews
FROM OutdoorGyms g
LEFT JOIN Reviews r ON r.gym_id = g.gym_id
GROUP BY g.gym_id, g.gym_name;

CREATE OR REPLACE VIEW vw_gym_maintenance_summary AS
SELECT
  g.gym_id,
  g.gym_name,
  COALESCE(SUM(CASE WHEN mr.request_status IN ('Pending', 'In Progress') THEN 1 ELSE 0 END), 0) AS open_requests,
  COALESCE(SUM(CASE WHEN mr.request_status = 'Resolved' THEN 1 ELSE 0 END), 0)                  AS resolved_requests
FROM OutdoorGyms g
LEFT JOIN MaintenanceRequests mr ON mr.gym_id = g.gym_id
GROUP BY g.gym_id, g.gym_name;

-- monthly_price is the price stored on the subscription, not the current plan price.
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

CREATE OR REPLACE VIEW vw_gym_equipment_summary AS
SELECT
  g.gym_id,
  g.gym_name,
  i.equipment_type_id,
  t.equipment_name,
  i.quantity,
  i.condition_status
FROM OutdoorGyms g
JOIN EquipmentInventory i ON i.gym_id = g.gym_id
JOIN EquipmentTypes t     ON t.equipment_type_id = i.equipment_type_id;

INSERT IGNORE INTO schema_migrations (version) VALUES ('003_create_views');
