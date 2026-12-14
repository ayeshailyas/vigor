-- SQL reference for the Vigor API. PLS Do NOT run this file as a script: copy each statement into the
-- matching route or service function and bind values with mysql2 placeholders (?) in the order listed.
-- Whoever's doing API, you don't HAVE to use all of these...you can use just the ones that you want/the features list wants.
-- The backend hashes/verifies passwords and decides who may call each statement.
-- Scope parameters (entity_id, user_id) must come from the authenticated session, never from the request body.
-- A scoped write that changes 0 rows means "not found or not yours": return 404/403.
USE vigor;

-- ============================================================================
-- 1. Authentication and users
-- ============================================================================

-- Register a member.
-- Params: email, password_hash, first_name, last_name
INSERT INTO Users (email, password_hash, first_name, last_name, role)
VALUES (?, ?, ?, ?, 'Member');

-- Admin creates a staff account for an active municipality (0 rows inserted = unknown or inactive municipality).
-- Params: email, password_hash, first_name, last_name, entity_id
INSERT INTO Users (entity_id, email, password_hash, first_name, last_name, role)
SELECT e.entity_id, ?, ?, ?, ?, 'Staff'
FROM MunicipalEntities e
WHERE e.entity_id = ? AND e.is_active = TRUE;

-- Login lookup. Backend compares the hash and rejects is_active = FALSE.
-- Params: email
SELECT user_id, entity_id, email, password_hash, first_name, last_name, role, is_active
FROM Users
WHERE email = ?;

-- Session check by id.
-- Params: user_id
SELECT user_id, entity_id, email, first_name, last_name, role, is_active
FROM Users
WHERE user_id = ?;

-- Profile (no password_hash).
-- Params: user_id
SELECT user_id, entity_id, email, first_name, last_name, role, is_active, created_at, updated_at
FROM Users
WHERE user_id = ?;

-- Staff of one municipality.
-- Params: entity_id
SELECT user_id, email, first_name, last_name, role, is_active
FROM Users
WHERE entity_id = ? AND role = 'Staff'
ORDER BY last_name, first_name;

-- Update own profile. A duplicate email raises error 1062.
-- Params: first_name, last_name, email, user_id
UPDATE Users
SET first_name = ?, last_name = ?, email = ?
WHERE user_id = ?;

-- Change password (backend supplies the new hash).
-- Params: password_hash, user_id
UPDATE Users
SET password_hash = ?
WHERE user_id = ?;

-- Deactivate an account; rows stay so reviews and requests keep their author.
-- Params: user_id
UPDATE Users
SET is_active = FALSE
WHERE user_id = ?;

-- ============================================================================
-- 2. Municipal entities
-- ============================================================================

-- Public list.
SELECT entity_id, entity_name, contact_email, contact_phone, address
FROM MunicipalEntities
WHERE is_active = TRUE
ORDER BY entity_name;

-- Admin list (includes inactive).
SELECT entity_id, entity_name, contact_email, contact_phone, address, is_active
FROM MunicipalEntities
ORDER BY entity_name;

-- Params: entity_id
SELECT entity_id, entity_name, contact_email, contact_phone, address, is_active, created_at, updated_at
FROM MunicipalEntities
WHERE entity_id = ?;

-- Admin creates a municipality.
-- Params: entity_name, contact_email, contact_phone, address
INSERT INTO MunicipalEntities (entity_name, contact_email, contact_phone, address)
VALUES (?, ?, ?, ?);

-- Admin updates or deactivates a municipality (set is_active = FALSE instead of deleting).
-- Params: entity_name, contact_email, contact_phone, address, is_active, entity_id
UPDATE MunicipalEntities
SET entity_name = ?, contact_email = ?, contact_phone = ?, address = ?, is_active = ?
WHERE entity_id = ?;

-- A municipality's gyms: see "Gyms by municipality" in section 3.
-- A municipality's staff: see "Staff of one municipality" in section 1.
-- A municipality's subscription history: see section 7.

-- ============================================================================
-- 3. Outdoor gyms
-- ============================================================================

-- Active gyms.
SELECT gym_id, entity_id, gym_name, address, latitude, longitude, accessibility_info, image_url
FROM OutdoorGyms
WHERE is_active = TRUE
ORDER BY gym_name;

-- Gym detail.
-- Params: gym_id
SELECT gym_id, entity_id, gym_name, address, latitude, longitude, accessibility_info, image_url, is_active
FROM OutdoorGyms
WHERE gym_id = ?;

-- Accessibility information.
-- Params: gym_id
SELECT gym_id, gym_name, accessibility_info
FROM OutdoorGyms
WHERE gym_id = ?;

-- Search by name. Substring search cannot use a B-tree index; fine for small data, switch to a
-- FULLTEXT index or a prefix search (LIKE CONCAT(?, '%')) if the table grows.
-- Params: name_fragment
SELECT gym_id, entity_id, gym_name, address, latitude, longitude
FROM OutdoorGyms
WHERE is_active = TRUE AND gym_name LIKE CONCAT('%', ?, '%')
ORDER BY gym_name;

-- Search by address.
-- Params: address_fragment
SELECT gym_id, entity_id, gym_name, address, latitude, longitude
FROM OutdoorGyms
WHERE is_active = TRUE AND address LIKE CONCAT('%', ?, '%')
ORDER BY gym_name;

-- Gyms by municipality (management view: includes inactive gyms).
-- Params: entity_id
SELECT gym_id, gym_name, address, latitude, longitude, is_active
FROM OutdoorGyms
WHERE entity_id = ?
ORDER BY gym_name;

-- Active gyms that hold an equipment type.
-- Params: equipment_type_id
SELECT g.gym_id, g.gym_name, g.address, g.latitude, g.longitude, i.quantity, i.condition_status
FROM OutdoorGyms g
JOIN EquipmentInventory i ON i.gym_id = g.gym_id
WHERE g.is_active = TRUE AND i.equipment_type_id = ?
ORDER BY g.gym_name;

-- Gyms with an average rating at or above a minimum.
-- Params: minimum_average_rating
SELECT g.gym_id, g.gym_name, g.address, r.average_rating, r.total_reviews
FROM OutdoorGyms g
JOIN vw_gym_ratings_summary r ON r.gym_id = g.gym_id
WHERE g.is_active = TRUE AND r.average_rating >= ?
ORDER BY r.average_rating DESC, g.gym_name;

-- Radius search in km. The backend computes the bounding box:
--   d_lat = radius_km / 111.32;  d_lng = radius_km / (111.32 * COS(RADIANS(latitude)))
--   min_lat = latitude - d_lat, max_lat = latitude + d_lat, min_lng = longitude - d_lng, max_lng = longitude + d_lng
-- Rows without coordinates are excluded. Does not handle the 180th meridian.
-- Params: latitude, longitude, latitude, min_lat, max_lat, min_lng, max_lng, radius_km
SELECT
  gym_id, gym_name, address, latitude, longitude,
  (6371 * ACOS(LEAST(1, GREATEST(-1,
     COS(RADIANS(?)) * COS(RADIANS(latitude)) * COS(RADIANS(longitude) - RADIANS(?))
   + SIN(RADIANS(?)) * SIN(RADIANS(latitude))
  )))) AS distance_km
FROM OutdoorGyms
WHERE is_active = TRUE
  AND latitude  BETWEEN ? AND ?
  AND longitude BETWEEN ? AND ?
HAVING distance_km <= ?
ORDER BY distance_km;

-- Staff creates a gym. entity_id comes from the staff session; admins may pass any entity_id.
-- Params: entity_id, gym_name, address, latitude, longitude, accessibility_info, image_url
INSERT INTO OutdoorGyms (entity_id, gym_name, address, latitude, longitude, accessibility_info, image_url)
VALUES (?, ?, ?, ?, ?, ?, ?);

-- Staff updates or deactivates their own gym (is_active = FALSE is the "delete").
-- Params: gym_name, address, latitude, longitude, accessibility_info, image_url, is_active, gym_id, entity_id
UPDATE OutdoorGyms
SET gym_name = ?, address = ?, latitude = ?, longitude = ?, accessibility_info = ?, image_url = ?, is_active = ?
WHERE gym_id = ? AND entity_id = ?;

-- Admin version of the update (no ownership filter).
-- Params: gym_name, address, latitude, longitude, accessibility_info, image_url, is_active, gym_id
UPDATE OutdoorGyms
SET gym_name = ?, address = ?, latitude = ?, longitude = ?, accessibility_info = ?, image_url = ?, is_active = ?
WHERE gym_id = ?;

-- ============================================================================
-- 4. Equipment types and inventory
-- ============================================================================

SELECT equipment_type_id, equipment_name, description, image_url, is_active
FROM EquipmentTypes
ORDER BY equipment_name;

-- Admin creates an equipment type.
-- Params: equipment_name, description, image_url
INSERT INTO EquipmentTypes (equipment_name, description, image_url)
VALUES (?, ?, ?);

-- Admin updates or retires an equipment type.
-- Params: equipment_name, description, image_url, is_active, equipment_type_id
UPDATE EquipmentTypes
SET equipment_name = ?, description = ?, image_url = ?, is_active = ?
WHERE equipment_type_id = ?;

-- Inventory of a gym.
-- Params: gym_id
SELECT i.equipment_type_id, t.equipment_name, i.quantity, i.condition_status, i.last_updated
FROM EquipmentInventory i
JOIN EquipmentTypes t ON t.equipment_type_id = i.equipment_type_id
WHERE i.gym_id = ?
ORDER BY t.equipment_name;

-- One inventory row (quantity and condition).
-- Params: gym_id, equipment_type_id
SELECT quantity, condition_status, last_updated
FROM EquipmentInventory
WHERE gym_id = ? AND equipment_type_id = ?;

-- Gyms containing an equipment type: see "Active gyms that hold an equipment type" in section 3.

-- Staff adds equipment to their own gym using an active equipment type (0 rows = not yours or inactive type).
-- A duplicate gym/equipment pair raises error 1062.
-- Params: quantity, condition_status, equipment_type_id, gym_id, entity_id
INSERT INTO EquipmentInventory (gym_id, equipment_type_id, quantity, condition_status)
SELECT g.gym_id, t.equipment_type_id, ?, ?
FROM OutdoorGyms g
JOIN EquipmentTypes t ON t.equipment_type_id = ? AND t.is_active = TRUE
WHERE g.gym_id = ? AND g.entity_id = ?;

-- Staff updates quantity and condition for their own gym.
-- Params: quantity, condition_status, gym_id, equipment_type_id, entity_id
UPDATE EquipmentInventory i
JOIN OutdoorGyms g ON g.gym_id = i.gym_id
SET i.quantity = ?, i.condition_status = ?
WHERE i.gym_id = ? AND i.equipment_type_id = ? AND g.entity_id = ?;

-- Staff removes an inventory row from their own gym.
-- Params: gym_id, equipment_type_id, entity_id
DELETE i
FROM EquipmentInventory i
JOIN OutdoorGyms g ON g.gym_id = i.gym_id
WHERE i.gym_id = ? AND i.equipment_type_id = ? AND g.entity_id = ?;

-- ============================================================================
-- 5. Reviews
-- ============================================================================

-- Reviews for a gym, newest first.
-- Params: gym_id
SELECT r.review_id, r.user_id, u.first_name, u.last_name, r.rating, r.comment, r.created_at, r.updated_at
FROM Reviews r
JOIN Users u ON u.user_id = r.user_id
WHERE r.gym_id = ?
ORDER BY r.created_at DESC;

-- Reviews by a user.
-- Params: user_id
SELECT review_id, gym_id, rating, comment, created_at, updated_at
FROM Reviews
WHERE user_id = ?
ORDER BY created_at DESC;

-- Average rating and review count for a gym (NULL / 0 when there are no reviews).
-- Params: gym_id
SELECT gym_id, average_rating, total_reviews
FROM vw_gym_ratings_summary
WHERE gym_id = ?;

-- A second review by the same user for the same gym raises error 1062.
-- Params: user_id, gym_id, rating, comment
INSERT INTO Reviews (user_id, gym_id, rating, comment)
VALUES (?, ?, ?, ?);

-- Params: rating, comment, review_id, user_id
UPDATE Reviews
SET rating = ?, comment = ?
WHERE review_id = ? AND user_id = ?;

-- Params: review_id, user_id
DELETE FROM Reviews
WHERE review_id = ? AND user_id = ?;

-- ============================================================================
-- 6. Maintenance
-- ============================================================================

-- Member submits a request for an active gym (0 rows = unknown or inactive gym).
-- Params: user_id, equipment_type_id, description, gym_id
INSERT INTO MaintenanceRequests (gym_id, user_id, equipment_type_id, description)
SELECT g.gym_id, ?, ?, ?
FROM OutdoorGyms g
WHERE g.gym_id = ? AND g.is_active = TRUE;

-- Requests for a gym.
-- Params: gym_id
SELECT request_id, gym_id, user_id, equipment_type_id, description, request_status, status_notes,
       submitted_at, updated_at, resolved_at
FROM MaintenanceRequests
WHERE gym_id = ?
ORDER BY submitted_at DESC;

-- Requests submitted by a user.
-- Params: user_id
SELECT request_id, gym_id, equipment_type_id, description, request_status, status_notes, submitted_at, resolved_at
FROM MaintenanceRequests
WHERE user_id = ?
ORDER BY submitted_at DESC;

-- One request. The backend checks the caller owns it or manages its gym.
-- Params: request_id
SELECT mr.request_id, mr.gym_id, g.entity_id, mr.user_id, mr.equipment_type_id, mr.description,
       mr.request_status, mr.status_notes, mr.submitted_at, mr.updated_at, mr.resolved_at
FROM MaintenanceRequests mr
JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
WHERE mr.request_id = ?;

-- Unresolved requests, platform-wide (admin).
SELECT request_id, gym_id, user_id, equipment_type_id, description, request_status, submitted_at
FROM MaintenanceRequests
WHERE request_status IN ('Pending', 'In Progress')
ORDER BY submitted_at;

-- Requests for a municipality's gyms (staff). Optional status filter: add AND mr.request_status = ?.
-- Params: entity_id
SELECT mr.request_id, mr.gym_id, g.gym_name, mr.user_id, mr.equipment_type_id, mr.description,
       mr.request_status, mr.submitted_at
FROM MaintenanceRequests mr
JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
WHERE g.entity_id = ?
ORDER BY mr.submitted_at DESC;

-- Request counts by status for a municipality.
-- Params: entity_id
SELECT mr.request_status, COUNT(*) AS request_count
FROM MaintenanceRequests mr
JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
WHERE g.entity_id = ?
GROUP BY mr.request_status
ORDER BY mr.request_status;

-- Status history of a request.
-- Params: request_id
SELECT mu.update_id, mu.request_id, mu.user_id, u.first_name, u.last_name, e.entity_name,
       mu.previous_status, mu.new_status, mu.status_notes, mu.created_at
FROM MaintenanceUpdates mu
JOIN Users u ON u.user_id = mu.user_id
LEFT JOIN MunicipalEntities e ON e.entity_id = u.entity_id
WHERE mu.request_id = ?
ORDER BY mu.created_at, mu.update_id;

-- ---- Staff status change: run steps 1-3 in ONE transaction (START TRANSACTION ... COMMIT; ROLLBACK on any error).
-- Step 1: lock the row and read the previous status (no row = not found or not your municipality).
-- Params: request_id, entity_id
SELECT mr.request_status
FROM MaintenanceRequests mr
JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
WHERE mr.request_id = ? AND g.entity_id = ?
FOR UPDATE OF mr;

-- Step 2: update. resolved_at is set only for Resolved and cleared otherwise (reopening clears it).
-- A note added to a resolved request keeps the first resolved_at.
-- Cancelled requests cannot be changed by staff. The backend validates the new status first.
-- Params: request_status, status_notes, request_status, request_id, entity_id
UPDATE MaintenanceRequests mr
JOIN OutdoorGyms g ON g.gym_id = mr.gym_id
SET mr.request_status = ?,
    mr.status_notes   = ?,
    mr.resolved_at    = CASE WHEN ? = 'Resolved' THEN COALESCE(mr.resolved_at, CURRENT_TIMESTAMP) END
WHERE mr.request_id = ?
  AND g.entity_id = ?
  AND mr.request_status <> 'Cancelled';

-- Step 3: history row (previous_status from step 1, user_id = the staff member).
-- Params: request_id, user_id, previous_status, new_status, status_notes
INSERT INTO MaintenanceUpdates (request_id, user_id, previous_status, new_status, status_notes)
VALUES (?, ?, ?, ?, ?);

-- ---- Member cancellation (also the behavior of DELETE /api/maintenance-requests/:request_id): ONE transaction.
-- Step 1: lock and read (no row = not found, not yours, or no longer cancellable).
-- Params: request_id, user_id
SELECT request_status
FROM MaintenanceRequests
WHERE request_id = ? AND user_id = ? AND request_status IN ('Pending', 'In Progress')
FOR UPDATE;

-- Step 2: cancel.
-- Params: request_id, user_id
UPDATE MaintenanceRequests
SET request_status = 'Cancelled', status_notes = 'Cancelled by the member.', resolved_at = NULL
WHERE request_id = ? AND user_id = ? AND request_status IN ('Pending', 'In Progress');

-- Step 3: history row (same shape as the staff step 3, with new_status 'Cancelled').
-- Params: request_id, user_id, previous_status
INSERT INTO MaintenanceUpdates (request_id, user_id, previous_status, new_status, status_notes)
VALUES (?, ?, ?, 'Cancelled', 'Cancelled by the member.');

-- ============================================================================
-- 7. Subscription plans and municipal subscriptions
-- ============================================================================

-- Active plans.
SELECT plan_id, plan_name, monthly_price, max_gyms, description
FROM SubscriptionPlans
WHERE is_active = TRUE
ORDER BY monthly_price;

-- Params: plan_id
SELECT plan_id, plan_name, monthly_price, max_gyms, description, is_active
FROM SubscriptionPlans
WHERE plan_id = ?;

-- Admin creates a plan.
-- Params: plan_name, monthly_price, max_gyms (NULL for no limit), description
INSERT INTO SubscriptionPlans (plan_name, monthly_price, max_gyms, description)
VALUES (?, ?, ?, ?);

-- Admin updates a plan or activates/deactivates it. Existing subscriptions keep their stored price.
-- Params: plan_name, monthly_price, max_gyms, description, is_active, plan_id
UPDATE SubscriptionPlans
SET plan_name = ?, monthly_price = ?, max_gyms = ?, description = ?, is_active = ?
WHERE plan_id = ?;

-- Create a subscription as Pending. Copies the plan's current price; inactive plans insert 0 rows.
-- Params: entity_id, start_date, plan_id
INSERT INTO MunicipalSubscriptions (entity_id, plan_id, monthly_price, start_date, subscription_status)
SELECT ?, p.plan_id, p.monthly_price, ?, 'Pending'
FROM SubscriptionPlans p
WHERE p.plan_id = ? AND p.is_active = TRUE;

-- Subscription history of a municipality (staff of that municipality or admin).
-- Params: entity_id
SELECT subscription_id, plan_id, monthly_price, start_date, end_date, subscription_status
FROM MunicipalSubscriptions
WHERE entity_id = ?
ORDER BY start_date DESC;

-- Same history with plan names, including municipalities that have none.
-- Params: entity_id
SELECT entity_id, entity_name, subscription_id, plan_name, subscription_status, monthly_price, start_date, end_date
FROM vw_municipal_subscription_summary
WHERE entity_id = ?
ORDER BY start_date;

-- All active subscriptions (admin).
SELECT s.subscription_id, s.entity_id, e.entity_name, s.plan_id, p.plan_name, s.monthly_price, s.start_date, s.end_date
FROM MunicipalSubscriptions s
JOIN MunicipalEntities e ON e.entity_id = s.entity_id
JOIN SubscriptionPlans p ON p.plan_id = s.plan_id
WHERE s.subscription_status = 'Active'
ORDER BY e.entity_name;

-- Change status. Activating a second subscription for a municipality raises error 1062 (one Active per municipality).
-- Params: subscription_status, end_date, subscription_id
UPDATE MunicipalSubscriptions
SET subscription_status = ?, end_date = ?
WHERE subscription_id = ?;

-- Cancel a subscription, ending it today (or on its start date if that is later).
-- Params: subscription_id
UPDATE MunicipalSubscriptions
SET subscription_status = 'Cancelled', end_date = GREATEST(start_date, CURRENT_DATE())
WHERE subscription_id = ? AND subscription_status IN ('Pending', 'Active', 'Suspended');

-- Change plan (manager or admin): run in ONE transaction. The backend first checks the plan is offered
-- and has room for the city's open gyms, then cancels the active subscription with the query above.
-- Params: entity_id, plan_id
INSERT INTO MunicipalSubscriptions (entity_id, plan_id, monthly_price, start_date, subscription_status)
SELECT ?, p.plan_id, p.monthly_price, CURRENT_DATE(), 'Active'
FROM SubscriptionPlans p
WHERE p.plan_id = ? AND p.is_active = TRUE;

-- ============================================================================
-- 8. Payments
-- ============================================================================

-- Payments of a subscription (admin).
-- Params: subscription_id
SELECT payment_id, subscription_id, amount, currency, payment_date, payment_status,
       transaction_reference, billing_period_start, billing_period_end
FROM Payments
WHERE subscription_id = ?
ORDER BY created_at;

-- Payments of a subscription, only if it belongs to the staff member's municipality.
-- Params: subscription_id, entity_id
SELECT p.payment_id, p.subscription_id, p.amount, p.currency, p.payment_date, p.payment_status,
       p.transaction_reference, p.billing_period_start, p.billing_period_end
FROM Payments p
JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
WHERE p.subscription_id = ? AND s.entity_id = ?
ORDER BY p.created_at;

-- All payments of a municipality.
-- Params: entity_id
SELECT p.payment_id, p.subscription_id, p.amount, p.currency, p.payment_date, p.payment_status, p.transaction_reference
FROM Payments p
JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
WHERE s.entity_id = ?
ORDER BY p.created_at;

-- Full payment history (admin).
SELECT payment_id, subscription_id, amount, currency, payment_date, payment_status, transaction_reference
FROM Payments
ORDER BY created_at DESC;

-- Total successful payments in [period_start, period_end).
-- Params: period_start, period_end
SELECT COALESCE(SUM(amount), 0) AS total_successful
FROM Payments
WHERE payment_status = 'Successful' AND payment_date >= ? AND payment_date < ?;

-- Count and total by status for a municipality.
-- Params: entity_id
SELECT p.payment_status, COUNT(*) AS payment_count, COALESCE(SUM(p.amount), 0) AS total_amount
FROM Payments p
JOIN MunicipalSubscriptions s ON s.subscription_id = p.subscription_id
WHERE s.entity_id = ?
GROUP BY p.payment_status
ORDER BY p.payment_status;

-- Failed payments.
SELECT payment_id, subscription_id, amount, currency, payment_date, transaction_reference
FROM Payments
WHERE payment_status = 'Failed'
ORDER BY created_at DESC;

-- Pending payments.
SELECT payment_id, subscription_id, amount, currency, billing_period_start, billing_period_end
FROM Payments
WHERE payment_status = 'Pending'
ORDER BY created_at;

-- Record a payment. Successful payments must be inserted with payment_date (the schema enforces it).
-- Params: subscription_id, amount, currency, payment_status, payment_date, transaction_reference, billing_period_start, billing_period_end
INSERT INTO Payments (subscription_id, amount, currency, payment_status, payment_date, transaction_reference, billing_period_start, billing_period_end)
VALUES (?, ?, ?, ?, ?, ?, ?, ?);

-- Update a payment after the provider confirms it. When it should also activate a subscription, run this
-- and the subscription status update in one transaction.
-- Params: payment_status, payment_date, transaction_reference, payment_id
UPDATE Payments
SET payment_status = ?, payment_date = ?, transaction_reference = ?
WHERE payment_id = ?;

-- ============================================================================
-- 9. Check-ins (bonus)
-- ============================================================================

-- Check in to an active gym (0 rows = unknown or inactive gym).
-- Params: user_id, gym_id
INSERT INTO Checkins (user_id, gym_id)
SELECT ?, g.gym_id
FROM OutdoorGyms g
WHERE g.gym_id = ? AND g.is_active = TRUE;

-- Params: user_id
SELECT checkin_id, gym_id, checked_in_at
FROM Checkins
WHERE user_id = ?
ORDER BY checked_in_at DESC;

-- Params: gym_id
SELECT checkin_id, user_id, checked_in_at
FROM Checkins
WHERE gym_id = ?
ORDER BY checked_in_at DESC;

-- Visit count per gym (0 for a gym without check-ins).
-- Params: gym_id
SELECT g.gym_id, COUNT(c.checkin_id) AS visit_count
FROM OutdoorGyms g
LEFT JOIN Checkins c ON c.gym_id = g.gym_id
WHERE g.gym_id = ?
GROUP BY g.gym_id;

-- Active gyms with the most check-ins this month.
-- Params: limit
SELECT g.gym_id, g.gym_name, COUNT(*) AS checkins
FROM Checkins c
JOIN OutdoorGyms g ON g.gym_id = c.gym_id
WHERE g.is_active = TRUE
  AND c.checked_in_at >= CURDATE() - INTERVAL DAYOFMONTH(CURDATE()) - 1 DAY
GROUP BY g.gym_id, g.gym_name
ORDER BY checkins DESC, g.gym_name
LIMIT ?;
