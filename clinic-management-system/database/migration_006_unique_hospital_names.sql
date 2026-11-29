USE clinic_management;

DELIMITER $$

DROP PROCEDURE IF EXISTS add_unique_hospital_name$$
CREATE PROCEDURE add_unique_hospital_name()
BEGIN
    IF EXISTS (
        SELECT 1
        FROM hospitals
        GROUP BY LOWER(TRIM(name))
        HAVING COUNT(*) > 1
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Duplicate hospital names exist; resolve them before applying migration 006.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = 'hospitals'
          AND index_name = 'uq_hospitals_name'
    ) THEN
        ALTER TABLE hospitals
            ADD CONSTRAINT uq_hospitals_name UNIQUE (name);
    END IF;
END$$

CALL add_unique_hospital_name()$$
DROP PROCEDURE add_unique_hospital_name$$

DELIMITER ;
