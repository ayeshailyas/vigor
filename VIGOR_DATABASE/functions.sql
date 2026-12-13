-- Vigor stored functions and procedures.
-- Run with the mysql client or MySQL Workbench so DELIMITER is honored.
-- Functions raise SQLSTATE 45000 'Gym does not exist' for an unknown gym_id and return NULL for a NULL input.
-- Managed hosts may require extra privileges for CREATE ROUTINE; check before deploying.
USE vigor;

DROP FUNCTION  IF EXISTS fn_get_gym_average_rating;
DROP FUNCTION  IF EXISTS fn_get_gym_review_count;
DROP PROCEDURE IF EXISTS sp_get_gyms_by_equipment;
DROP PROCEDURE IF EXISTS sp_get_gyms_by_municipality;

DELIMITER $$

-- IN p_gym_id INT. Returns DECIMAL(3,2): average rating, or NULL when the gym has no reviews.
CREATE FUNCTION fn_get_gym_average_rating(p_gym_id INT)
RETURNS DECIMAL(3,2)
READS SQL DATA
BEGIN
  DECLARE v_exists INT DEFAULT 0;
  DECLARE v_avg DECIMAL(3,2);

  IF p_gym_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COUNT(*) INTO v_exists FROM OutdoorGyms WHERE gym_id = p_gym_id;
  IF v_exists = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Gym does not exist';
  END IF;

  SELECT AVG(rating) INTO v_avg FROM Reviews WHERE gym_id = p_gym_id;
  RETURN v_avg;
END$$

-- IN p_gym_id INT. Returns INT: number of reviews (0 when none).
CREATE FUNCTION fn_get_gym_review_count(p_gym_id INT)
RETURNS INT
READS SQL DATA
BEGIN
  DECLARE v_exists INT DEFAULT 0;
  DECLARE v_count INT DEFAULT 0;

  IF p_gym_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COUNT(*) INTO v_exists FROM OutdoorGyms WHERE gym_id = p_gym_id;
  IF v_exists = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Gym does not exist';
  END IF;

  SELECT COUNT(*) INTO v_count FROM Reviews WHERE gym_id = p_gym_id;
  RETURN v_count;
END$$

-- IN p_equipment_type_id INT. Active gyms that hold this equipment (same rule as the public search query).
CREATE PROCEDURE sp_get_gyms_by_equipment(IN p_equipment_type_id INT)
BEGIN
  SELECT
    g.gym_id, g.gym_name, g.address, g.latitude, g.longitude,
    i.quantity, i.condition_status
  FROM OutdoorGyms g
  JOIN EquipmentInventory i ON i.gym_id = g.gym_id
  WHERE i.equipment_type_id = p_equipment_type_id
    AND g.is_active = TRUE
  ORDER BY g.gym_name;
END$$

-- IN p_entity_id INT. Every gym of the municipality, including inactive ones (management view).
CREATE PROCEDURE sp_get_gyms_by_municipality(IN p_entity_id INT)
BEGIN
  SELECT
    gym_id, entity_id, gym_name, address, latitude, longitude,
    accessibility_info, image_url, is_active, created_at, updated_at
  FROM OutdoorGyms
  WHERE entity_id = p_entity_id
  ORDER BY gym_name;
END$$

DELIMITER ;

INSERT IGNORE INTO schema_migrations (version) VALUES ('004_create_routines');
