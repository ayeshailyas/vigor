-- Secondary indexes matched to queries.sql. Run once, after schema.sql (a second run fails on existing names).
-- Primary keys, unique keys and foreign keys are already indexed and are not repeated.
-- Re-check with EXPLAIN once real data exists.
USE vigor;

-- Gyms: municipality list sorted by name; active list sorted by name; name search by prefix.
CREATE INDEX idx_gyms_entity_name  ON OutdoorGyms (entity_id, gym_name);
CREATE INDEX idx_gyms_active_name  ON OutdoorGyms (is_active, gym_name);
CREATE INDEX idx_gyms_name         ON OutdoorGyms (gym_name);
-- Bounding-box prefilter for the radius query.
CREATE INDEX idx_gyms_lat_lng      ON OutdoorGyms (latitude, longitude);

-- Reviews: a gym's or a user's reviews, newest first.
CREATE INDEX idx_reviews_gym_created  ON Reviews (gym_id, created_at);
CREATE INDEX idx_reviews_user_created ON Reviews (user_id, created_at);

-- Maintenance: by gym and status, by user, global open list, and status history.
CREATE INDEX idx_requests_gym_status_submitted ON MaintenanceRequests (gym_id, request_status, submitted_at);
CREATE INDEX idx_requests_user_submitted       ON MaintenanceRequests (user_id, submitted_at);
CREATE INDEX idx_requests_status_submitted     ON MaintenanceRequests (request_status, submitted_at);
CREATE INDEX idx_updates_request_created       ON MaintenanceUpdates (request_id, created_at);

-- Subscriptions and payments.
CREATE INDEX idx_subscriptions_entity_start ON MunicipalSubscriptions (entity_id, start_date);
CREATE INDEX idx_subscriptions_status       ON MunicipalSubscriptions (subscription_status);
CREATE INDEX idx_payments_subscription_created ON Payments (subscription_id, created_at);
CREATE INDEX idx_payments_status_created    ON Payments (payment_status, created_at);
CREATE INDEX idx_payments_date              ON Payments (payment_date);

-- Check-in history.
CREATE INDEX idx_checkins_user_time ON Checkins (user_id, checked_in_at);
CREATE INDEX idx_checkins_gym_time  ON Checkins (gym_id, checked_in_at);

INSERT IGNORE INTO schema_migrations (version) VALUES ('002_create_indexes');
