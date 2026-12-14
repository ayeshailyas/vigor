-- Adds New York City, its 10 gyms, and their equipment to a database that already has data.
-- Safe to run more than once: it skips anything that's already there, and changes nothing else.
-- A new local database doesn't need this, because seed.sql includes the same gyms.
-- The gyms are placed at real parks, but their equipment is invented. This is not data from NYC Parks.
USE vigor;
SET NAMES utf8mb4;
START TRANSACTION;

INSERT INTO MunicipalEntities (entity_name, contact_email, contact_phone, address)
SELECT 'New York City Outdoor Fitness', 'gyms@nycfitness.example', '555-014-4004', 'New York, NY'
WHERE NOT EXISTS (
  SELECT 1 FROM MunicipalEntities WHERE entity_name = 'New York City Outdoor Fitness'
);

SET @nyc = (SELECT MIN(entity_id) FROM MunicipalEntities WHERE entity_name = 'New York City Outdoor Fitness');

INSERT INTO OutdoorGyms (entity_id, gym_name, address, latitude, longitude, accessibility_info)
SELECT @nyc, n.gym_name, n.address, n.latitude, n.longitude, n.accessibility_info
FROM (
  VALUES
    ROW('Tompkins Square Park Bars', 'E 10th St & Avenue A, New York, NY', 40.726500, -73.981700, 'Paved paths from every entrance.'),
    ROW('Marcus Garvey Park Gym', 'Madison Ave & E 120th St, New York, NY', 40.804000, -73.943200, NULL),
    ROW('McCarren Park Fitness Area', 'Bedford Ave & N 12th St, Brooklyn, NY', 40.720600, -73.952000, 'Level, paved surface beside the track.'),
    ROW('Prospect Park Parade Ground Gym', 'Parkside Ave & Coney Island Ave, Brooklyn, NY', 40.651200, -73.967500, NULL),
    ROW('Astoria Park Gym', '19th St & 23rd Dr, Queens, NY', 40.778700, -73.922500, 'Some hills on the way in from 19th Street.'),
    ROW('Flushing Meadows Workout Area', 'Grand Central Pkwy & 111th St, Queens, NY', 40.746200, -73.845800, 'Flat paths and wide entrances.'),
    ROW('Macombs Dam Park Gym', 'E 161st St & River Ave, Bronx, NY', 40.827300, -73.928300, 'Street-level entrance.'),
    ROW('Van Cortlandt Park Gym', 'Broadway & W 242nd St, Bronx, NY', 40.889300, -73.898600, NULL),
    ROW('St. Mary''s Park Gym', 'St Ann''s Ave & E 147th St, Bronx, NY', 40.811200, -73.912700, 'Steep paths from the street.'),
    ROW('Clove Lakes Park Gym', 'Clove Rd & Victory Blvd, Staten Island, NY', 40.616700, -74.111000, NULL)
) AS n (gym_name, address, latitude, longitude, accessibility_info)
WHERE NOT EXISTS (
  SELECT 1 FROM OutdoorGyms g WHERE g.entity_id = @nyc AND g.gym_name = n.gym_name
);

-- Matched by name, because the IDs differ between databases.
INSERT INTO EquipmentInventory (gym_id, equipment_type_id, quantity, condition_status)
SELECT g.gym_id, t.equipment_type_id, n.quantity, n.condition_status
FROM (
  VALUES
    ROW('Tompkins Square Park Bars', 'Pull-up Bar', 4, 'Good'),
    ROW('Tompkins Square Park Bars', 'Parallel Bars', 2, 'Good'),
    ROW('Tompkins Square Park Bars', 'Push-up Station', 1, 'Fair'),
    ROW('Marcus Garvey Park Gym', 'Pull-up Bar', 2, 'Good'),
    ROW('Marcus Garvey Park Gym', 'Sit-up Bench', 2, 'Fair'),
    ROW('McCarren Park Fitness Area', 'Pull-up Bar', 3, 'Good'),
    ROW('McCarren Park Fitness Area', 'Parallel Bars', 2, 'Good'),
    ROW('McCarren Park Fitness Area', 'Balance Beam', 1, 'Good'),
    ROW('McCarren Park Fitness Area', 'Sit-up Bench', 1, 'Fair'),
    ROW('Prospect Park Parade Ground Gym', 'Leg Press', 1, 'Good'),
    ROW('Prospect Park Parade Ground Gym', 'Elliptical Trainer', 2, 'Fair'),
    ROW('Prospect Park Parade Ground Gym', 'Exercise Bike', 2, 'Good'),
    ROW('Astoria Park Gym', 'Pull-up Bar', 2, 'Good'),
    ROW('Astoria Park Gym', 'Parallel Bars', 1, 'Needs Repair'),
    ROW('Astoria Park Gym', 'Elliptical Trainer', 1, 'Good'),
    ROW('Flushing Meadows Workout Area', 'Leg Press', 2, 'Good'),
    ROW('Flushing Meadows Workout Area', 'Balance Beam', 2, 'Good'),
    ROW('Flushing Meadows Workout Area', 'Exercise Bike', 3, 'Poor'),
    ROW('Macombs Dam Park Gym', 'Pull-up Bar', 2, 'Good'),
    ROW('Macombs Dam Park Gym', 'Push-up Station', 2, 'Good'),
    ROW('Van Cortlandt Park Gym', 'Parallel Bars', 1, 'Fair'),
    ROW('Van Cortlandt Park Gym', 'Elliptical Trainer', 2, 'Good'),
    ROW('Van Cortlandt Park Gym', 'Sit-up Bench', 2, 'Good'),
    ROW('St. Mary''s Park Gym', 'Pull-up Bar', 1, 'Poor'),
    ROW('St. Mary''s Park Gym', 'Balance Beam', 1, 'Good'),
    ROW('Clove Lakes Park Gym', 'Leg Press', 1, 'Good'),
    ROW('Clove Lakes Park Gym', 'Sit-up Bench', 1, 'Good'),
    ROW('Clove Lakes Park Gym', 'Push-up Station', 1, 'Fair')
) AS n (gym_name, equipment_name, quantity, condition_status)
JOIN OutdoorGyms g ON g.entity_id = @nyc AND g.gym_name = n.gym_name
JOIN EquipmentTypes t ON t.equipment_name = n.equipment_name
WHERE NOT EXISTS (
  SELECT 1 FROM EquipmentInventory i
  WHERE i.gym_id = g.gym_id AND i.equipment_type_id = t.equipment_type_id
);

COMMIT;

-- Should show 10 gyms and 28 equipment rows.
SELECT COUNT(DISTINCT g.gym_id) AS nyc_gyms, COUNT(i.equipment_type_id) AS equipment_rows
FROM OutdoorGyms g
LEFT JOIN EquipmentInventory i ON i.gym_id = g.gym_id
WHERE g.entity_id = @nyc;
