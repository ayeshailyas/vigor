-- Fictional development data for an EMPTY vigor database. Not for production. Use to check api.
-- Re-running on a populated database fails on primary keys; to reload run dev_reset.sql,
-- then schema.sql, indexes.sql, views.sql, functions.sql, then this file.
-- All sample accounts share one bcrypt hash of the development password VigorDev123!
-- People, emails and addresses are invented.
USE vigor;
SET time_zone = '+00:00';

INSERT INTO MunicipalEntities (entity_id, entity_name, contact_email, contact_phone, address, is_active) VALUES
(1, 'Rivermark Parks Department', 'parks@rivermark.example', '555-014-1001', '100 Harbor Ave, Rivermark', TRUE),
(2, 'Cedar Hollow Recreation', 'info@cedarhollow.example', '555-014-2002', '20 Mill Road, Cedar Hollow', TRUE),
(3, 'Northfield Township', 'clerk@northfield.example', '555-014-3003', '1 Town Hall Lane, Northfield', TRUE);

INSERT INTO SubscriptionPlans (plan_id, plan_name, monthly_price, description, is_active) VALUES
(1, 'Starter', 49.00, 'Listing and maintenance tools for a small recreation department.', TRUE),
(2, 'Municipal', 149.00, 'Gym management, inventory, and maintenance workflow for a city department.', TRUE),
(3, 'Legacy Pilot', 29.00, 'Retired pilot plan. Existing history stays; new purchases are closed.', FALSE),
(4, 'Regional', 399.00, 'For large cities and park districts with many gyms across several departments.', TRUE);

INSERT INTO Users (user_id, entity_id, email, password_hash, first_name, last_name, role, is_manager, is_active) VALUES
(1, NULL, 'maya.chen@example.com', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Maya', 'Chen', 'Member', FALSE, TRUE),
(2, NULL, 'jordan.hale@example.com', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Jordan', 'Hale', 'Member', FALSE, TRUE),
(3, 1, 'priya.shah@rivermark.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Priya', 'Shah', 'Staff', TRUE, TRUE),
(4, 2, 'luis.ortega@cedarhollow.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Luis', 'Ortega', 'Staff', FALSE, TRUE),
(5, NULL, 'avery.quinn@vigor.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Avery', 'Quinn', 'Admin', FALSE, TRUE);

INSERT INTO OutdoorGyms (gym_id, entity_id, gym_name, address, latitude, longitude, accessibility_info, image_url, is_active) VALUES
(1, 1, 'Riverside Pull-up Park', '12 River Walk, Rivermark', 45.508100, -73.554000, 'Paved approach and a wide entrance.', 'https://images.example.com/vigor/riverside.jpg', TRUE),
(2, 1, 'Harbor Parallel Bars', '80 Dock Street, Rivermark', 45.512400, -73.561200, NULL, NULL, TRUE),
(3, 1, 'Maple Street Gym', '44 Maple Street, Rivermark', 45.501800, -73.548600, 'Street-level equipment. Bench seating nearby.', NULL, TRUE),
(4, 1, 'Canal Fitness Yard', '9 Canal Path, Rivermark', 45.519000, -73.570100, NULL, NULL, TRUE),
(5, 1, 'East Bank Outdoor Gym', '210 East Bank Road, Rivermark', 45.497500, -73.542300, NULL, NULL, TRUE),
(6, 1, 'Old Pier Station', '3 Pier Lane, Rivermark', 45.505000, -73.580000, 'Closed for resurfacing.', NULL, FALSE),
(7, 2, 'Cedar Hollow Green', '15 Green Loop, Cedar Hollow', 45.421100, -73.701200, 'Packed gravel path from the parking lot.', NULL, TRUE),
(8, 2, 'Mill Road Fitness Park', '88 Mill Road, Cedar Hollow', 45.428800, -73.692400, NULL, NULL, TRUE),
(9, 2, 'Quarry Loop Gym', '6 Quarry Loop, Cedar Hollow', 45.415600, -73.710800, NULL, NULL, TRUE),
(10, 2, 'Hilltop Bars', '400 Hilltop Drive, Cedar Hollow', 45.432000, -73.684500, 'Steep approach from the lower lot.', NULL, TRUE);

INSERT INTO EquipmentTypes (equipment_type_id, equipment_name, description, is_active) VALUES
(1, 'Pull-up Bar', 'Fixed bar for pull-ups and hangs.', TRUE),
(2, 'Parallel Bars', 'Pair of bars for dips and support holds.', TRUE),
(3, 'Leg Press', 'Outdoor leg press station.', TRUE),
(4, 'Elliptical Trainer', 'Standing elliptical trainer.', TRUE),
(5, 'Balance Beam', 'Low beam for balance work.', TRUE),
(6, 'Sit-up Bench', 'Inclined bench for sit-ups.', TRUE),
(7, 'Push-up Station', 'Raised handles for push-ups.', TRUE),
(8, 'Exercise Bike', 'Stationary outdoor bike.', TRUE);

INSERT INTO EquipmentInventory (gym_id, equipment_type_id, quantity, condition_status) VALUES
(1, 1, 2, 'Good'), (1, 2, 1, 'Fair'), (1, 3, 1, 'Good'),
(2, 1, 1, 'Good'), (2, 4, 1, 'Poor'), (2, 8, 1, 'Needs Repair'),
(3, 5, 2, 'Fair'), (3, 6, 1, 'Good'), (3, 7, 1, 'Good'),
(4, 2, 1, 'Good'), (4, 3, 1, 'Fair'),
(5, 1, 1, 'Fair'), (5, 8, 2, 'Good'),
(6, 6, 1, 'Poor'),
(7, 1, 1, 'Good'), (7, 4, 1, 'Good'), (7, 5, 1, 'Needs Repair'),
(8, 2, 1, 'Fair'), (8, 7, 1, 'Good'),
(9, 3, 1, 'Good');

INSERT INTO Reviews (review_id, user_id, gym_id, rating, comment) VALUES
(1, 1, 1, 5, 'Solid bars and enough space to warm up.'),
(2, 1, 2, 4, 'Busy on weekends, equipment is usable.'),
(3, 1, 3, 3, 'Fine for a short session. The beam is worn.'),
(4, 1, 4, 2, 'Limited equipment and the path was muddy.'),
(5, 1, 5, 1, 'One bike was loose and there was little else I could use.'),
(6, 2, 1, 4, 'Good pull-up setup. Parallel bars need paint.'),
(7, 2, 2, 5, 'Best station in Rivermark for a quick workout.'),
(8, 2, 3, 2, 'Sit-up bench is fine. The beam should be replaced.'),
(9, 2, 7, 3, 'Quiet park. The balance beam needs repair.'),
(10, 2, 8, 4, 'Clean station and easy to find from Mill Road.');

INSERT INTO MaintenanceRequests (request_id, gym_id, user_id, equipment_type_id, description, request_status, status_notes, resolved_at) VALUES
(1, 1, 1, 1, 'The second pull-up bar wobbles at the base.', 'Pending', NULL, NULL),
(2, 2, 2, 8, 'The exercise bike pedal sticks halfway through a turn.', 'In Progress', 'Replacement pedal ordered.', NULL),
(3, 3, 1, 5, 'The balance beam surface is worn smooth.', 'Resolved', 'Beam taped and scheduled for replacement.', '2026-02-12 18:30:00'),
(4, 4, 2, NULL, 'The path lights near the yard stay off after dusk.', 'Rejected', 'Lighting is outside the gym equipment budget.', NULL),
(5, 7, 1, 5, 'Submitted against the wrong gym.', 'Cancelled', 'Cancelled by the member.', NULL);

INSERT INTO MaintenanceUpdates (update_id, request_id, user_id, previous_status, new_status, status_notes) VALUES
(1, 2, 3, 'Pending', 'In Progress', 'Replacement pedal ordered.'),
(2, 3, 3, 'Pending', 'In Progress', 'Inspected the beam.'),
(3, 3, 3, 'In Progress', 'Resolved', 'Beam taped and scheduled for replacement.'),
(4, 4, 3, 'Pending', 'Rejected', 'Lighting is outside the gym equipment budget.'),
(5, 5, 1, 'Pending', 'Cancelled', 'Cancelled by the member.');

INSERT INTO MunicipalSubscriptions (subscription_id, entity_id, plan_id, monthly_price, start_date, end_date, subscription_status) VALUES
(1, 1, 2, 149.00, '2025-06-01', NULL, 'Active'),
(2, 2, 1, 49.00, '2024-01-01', '2024-12-31', 'Expired');

INSERT INTO Payments (payment_id, subscription_id, amount, currency, payment_date, payment_status, transaction_reference, billing_period_start, billing_period_end) VALUES
(1, 1, 149.00, 'USD', '2025-06-01 14:05:00', 'Successful', 'VIG-1001', '2025-06-01', '2025-06-30'),
(2, 1, 149.00, 'USD', '2025-07-01 14:02:00', 'Successful', 'VIG-1002', '2025-07-01', '2025-07-31'),
(3, 1, 149.00, 'USD', NULL, 'Pending', NULL, '2025-08-01', '2025-08-31'),
(4, 2, 49.00, 'USD', '2024-11-02 16:40:00', 'Failed', 'VIG-2001', '2024-11-01', '2024-11-30');

INSERT INTO Checkins (checkin_id, user_id, gym_id, checked_in_at) VALUES
(1, 1, 1, '2026-03-02 11:15:00'),
(2, 1, 1, '2026-03-09 11:20:00'),
(3, 1, 2, '2026-03-16 16:05:00'),
(4, 1, 3, '2026-04-01 09:40:00'),
(5, 1, 7, '2026-04-18 13:10:00'),
(6, 2, 1, '2026-03-04 07:55:00'),
(7, 2, 2, '2026-03-11 18:05:00'),
(8, 2, 8, '2026-03-20 12:30:00'),
(9, 2, 7, '2026-04-08 15:45:00'),
(10, 2, 8, '2026-05-02 10:05:00');
