USE vigor;

DROP TRIGGER IF EXISTS trg_maintenance_after_insert;
DROP TRIGGER IF EXISTS trg_users_before_insert;

DELIMITER $$

-- Trigger 1: Record initial maintenance request status.
CREATE TRIGGER trg_maintenance_after_insert
AFTER INSERT ON MaintenanceRequests
FOR EACH ROW
BEGIN
    INSERT INTO MaintenanceUpdates (
        request_id,
        user_id,
        previous_status,
        new_status,
        status_notes
    )
    VALUES (
        NEW.request_id,
        NEW.user_id,
        NULL,
        NEW.request_status,
        NEW.status_notes
    );
END$$

-- Trigger 2: Normalize email addresses when a user is created.
CREATE TRIGGER trg_users_before_insert
BEFORE INSERT ON Users
FOR EACH ROW
BEGIN
    SET NEW.email = LOWER(TRIM(NEW.email));
END$$

DELIMITER ;