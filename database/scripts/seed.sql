-- Fictional development data for an EMPTY vigor database. Not for production. Use to check api.
-- Re-running on a populated database fails on primary keys. To reload, see "Rebuilding your
-- local database" in database/README.md.
-- All sample accounts share one bcrypt hash of the development password VigorDev123!
-- People, emails and addresses are invented, apart from Ayesha, a team member.
-- The New York City gyms (11 to 20) are placed at real parks, but their equipment, staff, and
-- activity are invented. This is not data from NYC Parks.
USE vigor;
SET time_zone = '+00:00';
-- Recent activity is dated back from today, so dashboards and calendars always have current data.
SET @today = UTC_DATE();

INSERT INTO MunicipalEntities (entity_id, entity_name, contact_email, contact_phone, address, is_active) VALUES
(1, 'Rivermark Parks Department', 'parks@rivermark.example', '555-014-1001', '100 Harbor Ave, Rivermark', TRUE),
(2, 'Cedar Hollow Recreation', 'info@cedarhollow.example', '555-014-2002', '20 Mill Road, Cedar Hollow', TRUE),
(3, 'Northfield Township', 'clerk@northfield.example', '555-014-3003', '1 Town Hall Lane, Northfield', TRUE),
(4, 'New York City Outdoor Fitness', 'gyms@nycfitness.example', '555-014-4004', 'New York, NY', TRUE);

INSERT INTO SubscriptionPlans (plan_id, plan_name, monthly_price, max_gyms, description, is_active) VALUES
(1, 'Starter', 49.00, 5, 'Listing and maintenance tools for a small recreation department.', TRUE),
(2, 'Municipal', 149.00, 10, 'Gym management, inventory, and maintenance workflow for a city department.', TRUE),
(3, 'Legacy Pilot', 29.00, NULL, 'Retired pilot plan. Existing history stays; new purchases are closed.', FALSE),
(4, 'Regional', 399.00, 15, 'For large cities and park districts with many gyms across several departments.', TRUE);

INSERT INTO Users (user_id, entity_id, email, password_hash, first_name, last_name, role, is_manager, is_active, created_at) VALUES
(1, NULL, 'maya.chen@example.com', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Maya', 'Chen', 'Member', FALSE, TRUE, '2025-09-14 15:20:00'),
(2, NULL, 'jordan.hale@example.com', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Jordan', 'Hale', 'Member', FALSE, TRUE, '2025-10-02 18:45:00'),
(3, 1, 'priya.shah@rivermark.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Priya', 'Shah', 'Staff', TRUE, TRUE, '2025-05-20 14:00:00'),
(4, 2, 'luis.ortega@cedarhollow.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Luis', 'Ortega', 'Staff', FALSE, TRUE, '2025-06-11 14:30:00'),
(5, NULL, 'avery.quinn@vigor.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Avery', 'Quinn', 'Admin', FALSE, TRUE, '2025-01-06 13:00:00'),
(6, NULL, 'ayesha.ilyas@gmail.com', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Ayesha', 'Ilyas', 'Member', FALSE, TRUE, @today - INTERVAL 340 DAY),
(7, 4, 'nina.brooks@nycfitness.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Nina', 'Brooks', 'Staff', TRUE, TRUE, '2025-08-04 14:00:00'),
(8, 3, 'erin.walsh@northfield.example', '$2b$10$1VFFxD0CkK.Yzg41SfQcXeJo88Ta.4DKt.xQJ4A2ULvWboSC4UuHa', 'Erin', 'Walsh', 'Staff', TRUE, TRUE, @today - INTERVAL 2 DAY);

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
(10, 2, 'Hilltop Bars', '400 Hilltop Drive, Cedar Hollow', 45.432000, -73.684500, 'Steep approach from the lower lot.', NULL, TRUE),
(11, 4, 'Tompkins Square Park Bars', 'E 10th St & Avenue A, New York, NY', 40.726500, -73.981700, 'Paved paths from every entrance.', NULL, TRUE),
(12, 4, 'Marcus Garvey Park Gym', 'Madison Ave & E 120th St, New York, NY', 40.804000, -73.943200, NULL, NULL, TRUE),
(13, 4, 'McCarren Park Fitness Area', 'Bedford Ave & N 12th St, Brooklyn, NY', 40.720600, -73.952000, 'Level, paved surface beside the track.', NULL, TRUE),
(14, 4, 'Prospect Park Parade Ground Gym', 'Parkside Ave & Coney Island Ave, Brooklyn, NY', 40.651200, -73.967500, NULL, NULL, TRUE),
(15, 4, 'Astoria Park Gym', '19th St & 23rd Dr, Queens, NY', 40.778700, -73.922500, 'Some hills on the way in from 19th Street.', NULL, TRUE),
(16, 4, 'Flushing Meadows Workout Area', 'Grand Central Pkwy & 111th St, Queens, NY', 40.746200, -73.845800, 'Flat paths and wide entrances.', NULL, TRUE),
(17, 4, 'Macombs Dam Park Gym', 'E 161st St & River Ave, Bronx, NY', 40.827300, -73.928300, 'Street-level entrance.', NULL, TRUE),
(18, 4, 'Van Cortlandt Park Gym', 'Broadway & W 242nd St, Bronx, NY', 40.889300, -73.898600, NULL, NULL, TRUE),
(19, 4, 'St. Mary''s Park Gym', 'St Ann''s Ave & E 147th St, Bronx, NY', 40.811200, -73.912700, 'Steep paths from the street.', NULL, TRUE),
(20, 4, 'Clove Lakes Park Gym', 'Clove Rd & Victory Blvd, Staten Island, NY', 40.616700, -74.111000, NULL, NULL, TRUE);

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
(9, 3, 1, 'Good'),
(11, 1, 4, 'Good'), (11, 2, 2, 'Good'), (11, 7, 1, 'Fair'),
(12, 1, 2, 'Good'), (12, 6, 2, 'Fair'),
(13, 1, 3, 'Good'), (13, 2, 2, 'Good'), (13, 5, 1, 'Good'), (13, 6, 1, 'Fair'),
(14, 3, 1, 'Good'), (14, 4, 2, 'Fair'), (14, 8, 2, 'Good'),
(15, 1, 2, 'Good'), (15, 2, 1, 'Needs Repair'), (15, 4, 1, 'Good'),
(16, 3, 2, 'Good'), (16, 5, 2, 'Good'), (16, 8, 3, 'Poor'),
(17, 1, 2, 'Good'), (17, 7, 2, 'Good'),
(18, 2, 1, 'Fair'), (18, 4, 2, 'Good'), (18, 6, 2, 'Good'),
(19, 1, 1, 'Poor'), (19, 5, 1, 'Good'),
(20, 3, 1, 'Good'), (20, 6, 1, 'Good'), (20, 7, 1, 'Fair');

INSERT INTO Reviews (review_id, user_id, gym_id, rating, comment, created_at) VALUES
(1, 1, 1, 5, 'Solid bars and enough space to warm up.', @today - INTERVAL 210 DAY + INTERVAL 15 HOUR),
(2, 1, 2, 4, 'Busy on weekends, equipment is usable.', @today - INTERVAL 188 DAY + INTERVAL 16 HOUR),
(3, 1, 3, 3, 'Fine for a short session. The beam is worn.', @today - INTERVAL 150 DAY + INTERVAL 14 HOUR),
(4, 1, 4, 2, 'Limited equipment and the path was muddy.', @today - INTERVAL 121 DAY + INTERVAL 17 HOUR),
(5, 1, 5, 1, 'One bike was loose and there was little else I could use.', @today - INTERVAL 64 DAY + INTERVAL 13 HOUR),
(6, 2, 1, 4, 'Good pull-up setup. Parallel bars need paint.', @today - INTERVAL 199 DAY + INTERVAL 12 HOUR),
(7, 2, 2, 5, 'Best station in Rivermark for a quick workout.', @today - INTERVAL 172 DAY + INTERVAL 22 HOUR),
(8, 2, 3, 2, 'Sit-up bench is fine. The beam should be replaced.', @today - INTERVAL 140 DAY + INTERVAL 16 HOUR),
(9, 2, 7, 3, 'Quiet park. The balance beam needs repair.', @today - INTERVAL 95 DAY + INTERVAL 19 HOUR),
(10, 2, 8, 4, 'Clean station and easy to find from Mill Road.', @today - INTERVAL 41 DAY + INTERVAL 14 HOUR),
(11, 1, 7, 4, 'Calm spot with plenty of shade in the afternoon.', @today - INTERVAL 88 DAY + INTERVAL 20 HOUR),
(12, 1, 8, 5, 'Everything works and the surface drains well after rain.', @today - INTERVAL 52 DAY + INTERVAL 15 HOUR),
(13, 1, 9, 3, 'Only the leg press here, but it is in good shape.', @today - INTERVAL 19 DAY + INTERVAL 17 HOUR),
(14, 2, 4, 3, NULL, @today - INTERVAL 77 DAY + INTERVAL 21 HOUR),
(15, 2, 5, 4, 'Bikes are smooth since the last repair.', @today - INTERVAL 12 DAY + INTERVAL 13 HOUR),
(16, 2, 10, 2, 'Steep walk up and nothing installed yet.', @today - INTERVAL 30 DAY + INTERVAL 18 HOUR),
(17, 6, 1, 5, 'My regular spot. Bars are solid and it is never too crowded before work.', @today - INTERVAL 260 DAY + INTERVAL 13 HOUR),
(18, 6, 2, 4, 'Great view of the water. The bike could use some attention.', @today - INTERVAL 205 DAY + INTERVAL 22 HOUR),
(19, 6, 3, 4, 'Good bench and push-up handles. Street noise picks up after five.', @today - INTERVAL 133 DAY + INTERVAL 15 HOUR),
(20, 6, 5, 3, 'Decent for a warm-up, but there is only one pull-up bar.', @today - INTERVAL 98 DAY + INTERVAL 14 HOUR),
(21, 6, 7, 5, 'Worth the trip. Quiet, green, and well kept.', @today - INTERVAL 60 DAY + INTERVAL 16 HOUR),
(22, 6, 8, 4, NULL, @today - INTERVAL 33 DAY + INTERVAL 17 HOUR),
(23, 6, 9, 2, 'Hard to find and not much equipment.', @today - INTERVAL 9 DAY + INTERVAL 15 HOUR),
(24, 6, 11, 5, 'The best pull-up setup in the East Village. Friendly crowd.', @today - INTERVAL 70 DAY + INTERVAL 21 HOUR),
(25, 6, 13, 5, 'Plenty of bars, and the track is right there to warm up.', @today - INTERVAL 45 DAY + INTERVAL 16 HOUR),
(26, 6, 15, 4, 'Beautiful spot by the water. One set of bars is out of use.', @today - INTERVAL 22 DAY + INTERVAL 15 HOUR),
(27, 1, 11, 4, 'Great bars, but it fills up after work.', @today - INTERVAL 110 DAY + INTERVAL 22 HOUR),
(28, 1, 14, 4, 'Good mix of cardio machines.', @today - INTERVAL 66 DAY + INTERVAL 14 HOUR),
(29, 1, 16, 3, 'Lots of space. The bikes have seen better days.', @today - INTERVAL 37 DAY + INTERVAL 17 HOUR),
(30, 1, 17, 5, NULL, @today - INTERVAL 24 DAY + INTERVAL 13 HOUR),
(31, 2, 12, 4, 'Quiet in the mornings.', @today - INTERVAL 84 DAY + INTERVAL 12 HOUR),
(32, 2, 13, 4, 'Busy on weekends but worth it.', @today - INTERVAL 56 DAY + INTERVAL 18 HOUR),
(33, 2, 18, 5, 'Run the trails, then finish here.', @today - INTERVAL 29 DAY + INTERVAL 15 HOUR),
(34, 2, 19, 2, 'The pull-up bar spins when you grip it.', @today - INTERVAL 17 DAY + INTERVAL 19 HOUR),
(35, 2, 20, 4, 'Calm park and easy parking.', @today - INTERVAL 6 DAY + INTERVAL 16 HOUR);
-- Nobody has edited these reviews yet.
UPDATE Reviews SET updated_at = created_at WHERE review_id > 0;

INSERT INTO MaintenanceRequests (request_id, gym_id, user_id, equipment_type_id, description, request_status, status_notes, submitted_at, resolved_at) VALUES
(1, 1, 1, 1, 'The second pull-up bar wobbles at the base.', 'Pending', NULL, @today - INTERVAL 3 DAY + INTERVAL 14 HOUR, NULL),
(2, 2, 2, 8, 'The exercise bike pedal sticks halfway through a turn.', 'In Progress', 'Replacement pedal ordered.', @today - INTERVAL 11 DAY + INTERVAL 16 HOUR, NULL),
(3, 3, 1, 5, 'The balance beam surface is worn smooth.', 'Resolved', 'Beam taped and scheduled for replacement.', @today - INTERVAL 75 DAY + INTERVAL 13 HOUR, @today - INTERVAL 62 DAY + INTERVAL 18 HOUR),
(4, 4, 2, NULL, 'The path lights near the yard stay off after dusk.', 'Rejected', 'Lighting is outside the gym equipment budget.', @today - INTERVAL 48 DAY + INTERVAL 22 HOUR, NULL),
(5, 7, 1, 5, 'Submitted against the wrong gym.', 'Cancelled', 'Cancelled by the member.', @today - INTERVAL 36 DAY + INTERVAL 17 HOUR, NULL),
(6, 2, 6, 4, 'The elliptical squeaks loudly and the left handle is loose.', 'Pending', NULL, @today - INTERVAL 2 DAY + INTERVAL 13 HOUR, NULL),
(7, 1, 6, 2, 'Paint is peeling off the parallel bars and leaves flakes on your hands.', 'In Progress', 'Repainting is booked for next week.', @today - INTERVAL 16 DAY + INTERVAL 14 HOUR, NULL),
(8, 5, 6, 8, 'One of the bikes has no resistance at all.', 'Resolved', 'Resistance belt replaced and tested.', @today - INTERVAL 58 DAY + INTERVAL 15 HOUR, @today - INTERVAL 47 DAY + INTERVAL 19 HOUR),
(9, 8, 6, 2, 'A bolt is missing from the left support.', 'Resolved', 'Bolt replaced and all supports checked.', @today - INTERVAL 120 DAY + INTERVAL 16 HOUR, @today - INTERVAL 117 DAY + INTERVAL 15 HOUR),
(10, 3, 6, NULL, 'Could you add a water fountain here?', 'Rejected', 'Water access is handled by the utilities department.', @today - INTERVAL 90 DAY + INTERVAL 21 HOUR, NULL),
(11, 7, 6, 4, 'The elliptical is making a grinding noise.', 'Cancelled', 'Cancelled by the member.', @today - INTERVAL 27 DAY + INTERVAL 18 HOUR, NULL),
(12, 4, 1, 3, 'The leg press seat does not lock in place.', 'Pending', NULL, @today - INTERVAL 9 DAY + INTERVAL 20 HOUR, NULL),
(13, 8, 1, 7, 'One push-up handle has a sharp edge.', 'In Progress', 'Handle taped off until the new part arrives.', @today - INTERVAL 22 DAY + INTERVAL 15 HOUR, NULL),
(14, 9, 2, 3, 'The leg press is stiff at the bottom of the movement.', 'Pending', NULL, @today - INTERVAL 5 DAY + INTERVAL 17 HOUR, NULL),
(15, 7, 2, 5, 'The balance beam has a deep crack near one end.', 'In Progress', 'Beam closed off. Contractor quote requested.', @today - INTERVAL 14 DAY + INTERVAL 19 HOUR, NULL),
(16, 1, 2, 1, 'The grips on the first pull-up bar are worn through.', 'Resolved', 'Both bars have new grips.', @today - INTERVAL 104 DAY + INTERVAL 13 HOUR, @today - INTERVAL 92 DAY + INTERVAL 17 HOUR),
(17, 10, 1, NULL, 'The gate to the lower lot does not open from the inside.', 'Resolved', 'Latch repaired.', @today - INTERVAL 31 DAY + INTERVAL 16 HOUR, @today - INTERVAL 28 DAY + INTERVAL 15 HOUR),
(18, 15, 6, 2, 'One of the parallel bars has come loose from its post.', 'In Progress', 'Bars closed off. New bracket ordered.', @today - INTERVAL 21 DAY + INTERVAL 15 HOUR, NULL),
(19, 13, 6, 6, 'The foot strap on the sit-up bench is torn.', 'Resolved', 'Strap replaced.', @today - INTERVAL 43 DAY + INTERVAL 16 HOUR, @today - INTERVAL 39 DAY + INTERVAL 15 HOUR),
(20, 19, 2, 1, 'The pull-up bar spins in its brackets.', 'Pending', NULL, @today - INTERVAL 17 DAY + INTERVAL 20 HOUR, NULL),
(21, 16, 1, 8, 'Two bikes have missing pedals.', 'In Progress', 'Waiting on parts from the supplier.', @today - INTERVAL 37 DAY + INTERVAL 18 HOUR, NULL),
(22, 11, 1, 7, 'The push-up handles are slippery when wet.', 'Pending', NULL, @today - INTERVAL 4 DAY + INTERVAL 21 HOUR, NULL);

INSERT INTO MaintenanceUpdates (update_id, request_id, user_id, previous_status, new_status, status_notes, created_at) VALUES
(1, 2, 3, 'Pending', 'In Progress', 'Replacement pedal ordered.', @today - INTERVAL 8 DAY + INTERVAL 15 HOUR),
(2, 3, 3, 'Pending', 'In Progress', 'Inspected the beam.', @today - INTERVAL 70 DAY + INTERVAL 15 HOUR),
(3, 3, 3, 'In Progress', 'Resolved', 'Beam taped and scheduled for replacement.', @today - INTERVAL 62 DAY + INTERVAL 18 HOUR),
(4, 4, 3, 'Pending', 'Rejected', 'Lighting is outside the gym equipment budget.', @today - INTERVAL 44 DAY + INTERVAL 15 HOUR),
(5, 5, 1, 'Pending', 'Cancelled', 'Cancelled by the member.', @today - INTERVAL 36 DAY + INTERVAL 18 HOUR),
(6, 7, 3, 'Pending', 'In Progress', 'Repainting is booked for next week.', @today - INTERVAL 12 DAY + INTERVAL 16 HOUR),
(7, 8, 3, 'Pending', 'In Progress', 'Technician visit scheduled.', @today - INTERVAL 54 DAY + INTERVAL 14 HOUR),
(8, 8, 3, 'In Progress', 'Resolved', 'Resistance belt replaced and tested.', @today - INTERVAL 47 DAY + INTERVAL 19 HOUR),
(9, 9, 4, 'Pending', 'Resolved', 'Bolt replaced and all supports checked.', @today - INTERVAL 117 DAY + INTERVAL 15 HOUR),
(10, 10, 3, 'Pending', 'Rejected', 'Water access is handled by the utilities department.', @today - INTERVAL 85 DAY + INTERVAL 14 HOUR),
(11, 11, 6, 'Pending', 'Cancelled', 'Cancelled by the member.', @today - INTERVAL 26 DAY + INTERVAL 13 HOUR),
(12, 13, 4, 'Pending', 'In Progress', 'Handle taped off until the new part arrives.', @today - INTERVAL 20 DAY + INTERVAL 14 HOUR),
(13, 15, 4, 'Pending', 'In Progress', 'Beam closed off. Contractor quote requested.', @today - INTERVAL 13 DAY + INTERVAL 14 HOUR),
(14, 16, 3, 'Pending', 'In Progress', 'New grips ordered.', @today - INTERVAL 100 DAY + INTERVAL 15 HOUR),
(15, 16, 3, 'In Progress', 'Resolved', 'Both bars have new grips.', @today - INTERVAL 92 DAY + INTERVAL 17 HOUR),
(16, 17, 4, 'Pending', 'Resolved', 'Latch repaired.', @today - INTERVAL 28 DAY + INTERVAL 15 HOUR),
(17, 18, 7, 'Pending', 'In Progress', 'Bars closed off. New bracket ordered.', @today - INTERVAL 18 DAY + INTERVAL 14 HOUR),
(18, 19, 7, 'Pending', 'Resolved', 'Strap replaced.', @today - INTERVAL 39 DAY + INTERVAL 15 HOUR),
(19, 21, 7, 'Pending', 'In Progress', 'Waiting on parts from the supplier.', @today - INTERVAL 30 DAY + INTERVAL 14 HOUR),
(20, 1, 6, 'Pending', 'Pending', 'It wobbled for me too. The first bar is fine.', @today - INTERVAL 2 DAY + INTERVAL 12 HOUR),
(21, 7, 1, 'In Progress', 'In Progress', 'Still peeling, mostly on the left bar.', @today - INTERVAL 6 DAY + INTERVAL 17 HOUR),
(22, 20, 2, 'Pending', 'Pending', 'It spins even without much weight on it.', @today - INTERVAL 10 DAY + INTERVAL 16 HOUR);

-- A city pays for a month at a time, and end_date is the last day it has paid for. Three have paid
-- for 12 months. Cedar Hollow (2) ran out a week ago, so it's shown as Expired and its staff are locked
-- out. Northfield (3) was just approved and hasn't made its first payment.
SET @rivermark = @today + INTERVAL 10 DAY, @cedar_hollow = @today - INTERVAL 7 DAY, @nyc = @today + INTERVAL 20 DAY;
INSERT INTO MunicipalSubscriptions (subscription_id, entity_id, plan_id, monthly_price, start_date, end_date, subscription_status) VALUES
(1, 1, 2, 149.00, @rivermark + INTERVAL 1 DAY - INTERVAL 12 MONTH, @rivermark, 'Active'),
(2, 2, 1, 49.00, @cedar_hollow + INTERVAL 1 DAY - INTERVAL 12 MONTH, @cedar_hollow, 'Active'),
(3, 4, 4, 399.00, @nyc + INTERVAL 1 DAY - INTERVAL 12 MONTH, @nyc, 'Active'),
(4, 3, 1, 49.00, @today - INTERVAL 2 DAY, NULL, 'Pending');

-- The paid invoices, counting months back from the last one. Each was paid on its first day.
INSERT INTO Payments (subscription_id, amount, payment_date, payment_status, transaction_reference, billing_period_start, billing_period_end)
WITH RECURSIVE months (n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM months WHERE n < 12)
SELECT subscription_id, monthly_price, end_date + INTERVAL 1 DAY - INTERVAL n MONTH, 'Successful',
       CONCAT('VIG-', subscription_id, '-', DATE_FORMAT(end_date + INTERVAL 1 DAY - INTERVAL n MONTH, '%Y%m')),
       end_date + INTERVAL 1 DAY - INTERVAL n MONTH,
       end_date + INTERVAL 1 DAY - INTERVAL n - 1 MONTH - INTERVAL 1 DAY
FROM MunicipalSubscriptions
JOIN months
WHERE end_date IS NOT NULL
ORDER BY n DESC, subscription_id;

-- Each one's next invoice, for the month after its paid time. A first invoice has no dates yet,
-- because its month starts on the day it's paid.
INSERT INTO Payments (subscription_id, amount, payment_status, billing_period_start, billing_period_end)
SELECT subscription_id, monthly_price, 'Pending', end_date + INTERVAL 1 DAY, end_date + INTERVAL 1 MONTH
FROM MunicipalSubscriptions;

-- Times are in UTC. Ayesha (6) has the fullest history, including days with several visits.
INSERT INTO Checkins (user_id, gym_id, checked_in_at) VALUES
(1, 1, @today - INTERVAL 197 DAY + INTERVAL 13 HOUR), (1, 9, @today - INTERVAL 191 DAY + INTERVAL 21 HOUR),
(1, 1, @today - INTERVAL 187 DAY + INTERVAL 13 HOUR), (1, 8, @today - INTERVAL 182 DAY + INTERVAL 13 HOUR),
(1, 3, @today - INTERVAL 176 DAY + INTERVAL 22 HOUR), (1, 3, @today - INTERVAL 168 DAY + INTERVAL 13 HOUR),
(1, 8, @today - INTERVAL 161 DAY + INTERVAL 16 HOUR), (1, 7, @today - INTERVAL 161 DAY + INTERVAL 17 HOUR),
(1, 3, @today - INTERVAL 154 DAY + INTERVAL 13 HOUR), (1, 1, @today - INTERVAL 149 DAY + INTERVAL 21 HOUR),
(1, 2, @today - INTERVAL 149 DAY + INTERVAL 22 HOUR), (1, 7, @today - INTERVAL 143 DAY + INTERVAL 12 HOUR),
(1, 9, @today - INTERVAL 134 DAY + INTERVAL 14 HOUR), (1, 1, @today - INTERVAL 128 DAY + INTERVAL 12 HOUR),
(1, 1, @today - INTERVAL 119 DAY + INTERVAL 14 HOUR), (1, 9, @today - INTERVAL 115 DAY + INTERVAL 21 HOUR),
(1, 7, @today - INTERVAL 107 DAY + INTERVAL 14 HOUR), (1, 1, @today - INTERVAL 99 DAY + INTERVAL 22 HOUR),
(1, 9, @today - INTERVAL 99 DAY + INTERVAL 23 HOUR), (1, 7, @today - INTERVAL 92 DAY + INTERVAL 13 HOUR),
(1, 1, @today - INTERVAL 87 DAY + INTERVAL 12 HOUR), (1, 9, @today - INTERVAL 81 DAY + INTERVAL 14 HOUR),
(1, 2, @today - INTERVAL 73 DAY + INTERVAL 12 HOUR), (1, 7, @today - INTERVAL 68 DAY + INTERVAL 14 HOUR),
(1, 8, @today - INTERVAL 61 DAY + INTERVAL 14 HOUR), (1, 1, @today - INTERVAL 52 DAY + INTERVAL 21 HOUR),
(1, 7, @today - INTERVAL 48 DAY + INTERVAL 12 HOUR), (1, 1, @today - INTERVAL 43 DAY + INTERVAL 21 HOUR),
(1, 3, @today - INTERVAL 38 DAY + INTERVAL 21 HOUR), (1, 3, @today - INTERVAL 34 DAY + INTERVAL 16 HOUR),
(1, 2, @today - INTERVAL 29 DAY + INTERVAL 12 HOUR), (1, 1, @today - INTERVAL 25 DAY + INTERVAL 21 HOUR),
(1, 1, @today - INTERVAL 17 DAY + INTERVAL 13 HOUR), (1, 2, @today - INTERVAL 13 DAY + INTERVAL 12 HOUR),
(1, 2, @today - INTERVAL 9 DAY + INTERVAL 12 HOUR), (1, 8, @today - INTERVAL 9 DAY + INTERVAL 13 HOUR),
(1, 1, @today - INTERVAL 5 DAY + INTERVAL 21 HOUR), (1, 9, @today - INTERVAL 5 DAY + INTERVAL 22 HOUR),
(1, 7, @today - INTERVAL 1 DAY + INTERVAL 13 HOUR), (2, 7, @today - INTERVAL 186 DAY + INTERVAL 14 HOUR),
(2, 7, @today - INTERVAL 174 DAY + INTERVAL 21 HOUR), (2, 2, @today - INTERVAL 166 DAY + INTERVAL 14 HOUR),
(2, 2, @today - INTERVAL 161 DAY + INTERVAL 21 HOUR), (2, 2, @today - INTERVAL 153 DAY + INTERVAL 16 HOUR),
(2, 1, @today - INTERVAL 145 DAY + INTERVAL 22 HOUR), (2, 1, @today - INTERVAL 132 DAY + INTERVAL 13 HOUR),
(2, 7, @today - INTERVAL 125 DAY + INTERVAL 14 HOUR), (2, 2, @today - INTERVAL 119 DAY + INTERVAL 21 HOUR),
(2, 2, @today - INTERVAL 106 DAY + INTERVAL 21 HOUR), (2, 8, @today - INTERVAL 101 DAY + INTERVAL 22 HOUR),
(2, 2, @today - INTERVAL 92 DAY + INTERVAL 13 HOUR), (2, 7, @today - INTERVAL 92 DAY + INTERVAL 14 HOUR),
(2, 8, @today - INTERVAL 83 DAY + INTERVAL 16 HOUR), (2, 5, @today - INTERVAL 77 DAY + INTERVAL 14 HOUR),
(2, 2, @today - INTERVAL 67 DAY + INTERVAL 22 HOUR), (2, 1, @today - INTERVAL 56 DAY + INTERVAL 21 HOUR),
(2, 5, @today - INTERVAL 56 DAY + INTERVAL 22 HOUR), (2, 2, @today - INTERVAL 50 DAY + INTERVAL 21 HOUR),
(2, 8, @today - INTERVAL 44 DAY + INTERVAL 13 HOUR), (2, 1, @today - INTERVAL 44 DAY + INTERVAL 14 HOUR),
(2, 7, @today - INTERVAL 36 DAY + INTERVAL 16 HOUR), (2, 1, @today - INTERVAL 36 DAY + INTERVAL 17 HOUR),
(2, 8, @today - INTERVAL 24 DAY + INTERVAL 16 HOUR), (2, 8, @today - INTERVAL 13 DAY + INTERVAL 22 HOUR),
(2, 7, @today - INTERVAL 8 DAY + INTERVAL 21 HOUR), (2, 5, @today - INTERVAL 1 DAY + INTERVAL 21 HOUR),
(6, 5, @today - INTERVAL 327 DAY + INTERVAL 12 HOUR), (6, 1, @today - INTERVAL 322 DAY + INTERVAL 16 HOUR),
(6, 2, @today - INTERVAL 317 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 310 DAY + INTERVAL 12 HOUR),
(6, 7, @today - INTERVAL 310 DAY + INTERVAL 13 HOUR), (6, 1, @today - INTERVAL 304 DAY + INTERVAL 12 HOUR),
(6, 5, @today - INTERVAL 304 DAY + INTERVAL 13 HOUR), (6, 1, @today - INTERVAL 301 DAY + INTERVAL 16 HOUR),
(6, 2, @today - INTERVAL 293 DAY + INTERVAL 13 HOUR), (6, 7, @today - INTERVAL 289 DAY + INTERVAL 14 HOUR),
(6, 5, @today - INTERVAL 283 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 277 DAY + INTERVAL 22 HOUR),
(6, 1, @today - INTERVAL 271 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 264 DAY + INTERVAL 12 HOUR),
(6, 2, @today - INTERVAL 261 DAY + INTERVAL 12 HOUR), (6, 5, @today - INTERVAL 256 DAY + INTERVAL 21 HOUR),
(6, 2, @today - INTERVAL 251 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 246 DAY + INTERVAL 14 HOUR),
(6, 3, @today - INTERVAL 246 DAY + INTERVAL 15 HOUR), (6, 8, @today - INTERVAL 243 DAY + INTERVAL 13 HOUR),
(6, 2, @today - INTERVAL 243 DAY + INTERVAL 14 HOUR), (6, 7, @today - INTERVAL 238 DAY + INTERVAL 16 HOUR),
(6, 2, @today - INTERVAL 233 DAY + INTERVAL 12 HOUR), (6, 1, @today - INTERVAL 230 DAY + INTERVAL 14 HOUR),
(6, 3, @today - INTERVAL 230 DAY + INTERVAL 15 HOUR), (6, 3, @today - INTERVAL 227 DAY + INTERVAL 12 HOUR),
(6, 2, @today - INTERVAL 223 DAY + INTERVAL 12 HOUR), (6, 8, @today - INTERVAL 220 DAY + INTERVAL 16 HOUR),
(6, 2, @today - INTERVAL 213 DAY + INTERVAL 16 HOUR), (6, 1, @today - INTERVAL 207 DAY + INTERVAL 14 HOUR),
(6, 1, @today - INTERVAL 204 DAY + INTERVAL 12 HOUR), (6, 5, @today - INTERVAL 204 DAY + INTERVAL 13 HOUR),
(6, 2, @today - INTERVAL 201 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 194 DAY + INTERVAL 16 HOUR),
(6, 2, @today - INTERVAL 186 DAY + INTERVAL 21 HOUR), (6, 2, @today - INTERVAL 183 DAY + INTERVAL 12 HOUR),
(6, 3, @today - INTERVAL 178 DAY + INTERVAL 14 HOUR), (6, 1, @today - INTERVAL 171 DAY + INTERVAL 22 HOUR),
(6, 5, @today - INTERVAL 167 DAY + INTERVAL 13 HOUR), (6, 1, @today - INTERVAL 161 DAY + INTERVAL 22 HOUR),
(6, 1, @today - INTERVAL 155 DAY + INTERVAL 14 HOUR), (6, 1, @today - INTERVAL 150 DAY + INTERVAL 22 HOUR),
(6, 1, @today - INTERVAL 147 DAY + INTERVAL 22 HOUR), (6, 1, @today - INTERVAL 144 DAY + INTERVAL 22 HOUR),
(6, 3, @today - INTERVAL 139 DAY + INTERVAL 12 HOUR), (6, 7, @today - INTERVAL 135 DAY + INTERVAL 13 HOUR),
(6, 7, @today - INTERVAL 130 DAY + INTERVAL 13 HOUR), (6, 5, @today - INTERVAL 124 DAY + INTERVAL 21 HOUR),
(6, 8, @today - INTERVAL 104 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 80 DAY + INTERVAL 12 HOUR),
(6, 1, @today - INTERVAL 76 DAY + INTERVAL 12 HOUR), (6, 7, @today - INTERVAL 73 DAY + INTERVAL 12 HOUR),
(6, 7, @today - INTERVAL 71 DAY + INTERVAL 21 HOUR), (6, 8, @today - INTERVAL 68 DAY + INTERVAL 22 HOUR),
(6, 1, @today - INTERVAL 68 DAY + INTERVAL 23 HOUR), (6, 1, @today - INTERVAL 65 DAY + INTERVAL 13 HOUR),
(6, 1, @today - INTERVAL 61 DAY + INTERVAL 16 HOUR), (6, 1, @today - INTERVAL 57 DAY + INTERVAL 21 HOUR),
(6, 8, @today - INTERVAL 53 DAY + INTERVAL 21 HOUR), (6, 3, @today - INTERVAL 50 DAY + INTERVAL 13 HOUR),
(6, 5, @today - INTERVAL 50 DAY + INTERVAL 14 HOUR), (6, 1, @today - INTERVAL 46 DAY + INTERVAL 21 HOUR),
(6, 1, @today - INTERVAL 42 DAY + INTERVAL 14 HOUR), (6, 3, @today - INTERVAL 40 DAY + INTERVAL 13 HOUR),
(6, 1, @today - INTERVAL 38 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 34 DAY + INTERVAL 12 HOUR),
(6, 2, @today - INTERVAL 32 DAY + INTERVAL 13 HOUR), (6, 1, @today - INTERVAL 29 DAY + INTERVAL 21 HOUR),
(6, 1, @today - INTERVAL 25 DAY + INTERVAL 21 HOUR), (6, 1, @today - INTERVAL 23 DAY + INTERVAL 13 HOUR),
(6, 3, @today - INTERVAL 21 DAY + INTERVAL 16 HOUR), (6, 2, @today - INTERVAL 17 DAY + INTERVAL 12 HOUR),
(6, 1, @today - INTERVAL 14 DAY + INTERVAL 12 HOUR), (6, 2, @today - INTERVAL 14 DAY + INTERVAL 16 HOUR),
(6, 3, @today - INTERVAL 14 DAY + INTERVAL 22 HOUR), (6, 1, @today - INTERVAL 10 DAY + INTERVAL 22 HOUR),
(6, 7, @today - INTERVAL 10 DAY + INTERVAL 23 HOUR), (6, 1, @today - INTERVAL 7 DAY + INTERVAL 16 HOUR),
(6, 2, @today - INTERVAL 3 DAY + INTERVAL 13 HOUR), (6, 1, @today - INTERVAL 1 DAY + INTERVAL 13 HOUR),
(6, 7, @today - INTERVAL 1 DAY + INTERVAL 14 HOUR),
(1, 17, @today - INTERVAL 110 DAY + INTERVAL 13 HOUR), (1, 14, @today - INTERVAL 94 DAY + INTERVAL 16 HOUR),
(1, 14, @today - INTERVAL 80 DAY + INTERVAL 22 HOUR), (1, 16, @today - INTERVAL 66 DAY + INTERVAL 21 HOUR),
(1, 11, @today - INTERVAL 51 DAY + INTERVAL 21 HOUR), (1, 14, @today - INTERVAL 37 DAY + INTERVAL 22 HOUR),
(1, 11, @today - INTERVAL 24 DAY + INTERVAL 14 HOUR), (1, 11, @today - INTERVAL 3 DAY + INTERVAL 13 HOUR),
(2, 12, @today - INTERVAL 84 DAY + INTERVAL 22 HOUR), (2, 18, @today - INTERVAL 70 DAY + INTERVAL 13 HOUR),
(2, 13, @today - INTERVAL 57 DAY + INTERVAL 22 HOUR), (2, 18, @today - INTERVAL 42 DAY + INTERVAL 16 HOUR),
(2, 20, @today - INTERVAL 29 DAY + INTERVAL 13 HOUR), (2, 19, @today - INTERVAL 18 DAY + INTERVAL 14 HOUR),
(2, 18, @today - INTERVAL 17 DAY + INTERVAL 21 HOUR), (2, 12, @today - INTERVAL 6 DAY + INTERVAL 21 HOUR),
(6, 15, @today - INTERVAL 82 DAY + INTERVAL 13 HOUR), (6, 17, @today - INTERVAL 69 DAY + INTERVAL 14 HOUR),
(6, 13, @today - INTERVAL 62 DAY + INTERVAL 22 HOUR), (6, 15, @today - INTERVAL 52 DAY + INTERVAL 21 HOUR),
(6, 15, @today - INTERVAL 44 DAY + INTERVAL 13 HOUR), (6, 11, @today - INTERVAL 39 DAY + INTERVAL 13 HOUR),
(6, 13, @today - INTERVAL 33 DAY + INTERVAL 16 HOUR), (6, 11, @today - INTERVAL 28 DAY + INTERVAL 13 HOUR),
(6, 17, @today - INTERVAL 24 DAY + INTERVAL 22 HOUR), (6, 15, @today - INTERVAL 20 DAY + INTERVAL 21 HOUR),
(6, 11, @today - INTERVAL 18 DAY + INTERVAL 14 HOUR), (6, 15, @today - INTERVAL 15 DAY + INTERVAL 22 HOUR),
(6, 13, @today - INTERVAL 8 DAY + INTERVAL 21 HOUR), (6, 13, @today - INTERVAL 5 DAY + INTERVAL 22 HOUR);
