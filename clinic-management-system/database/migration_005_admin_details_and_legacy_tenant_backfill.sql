USE clinic_management;

DELIMITER $$

DROP PROCEDURE IF EXISTS add_column_if_missing$$
CREATE PROCEDURE add_column_if_missing(
    IN table_name_value VARCHAR(64),
    IN column_name_value VARCHAR(64),
    IN column_definition_value VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = table_name_value
          AND column_name = column_name_value
    ) THEN
        SET @migration_sql = CONCAT(
            'ALTER TABLE `', REPLACE(table_name_value, '`', '``'),
            '` ADD COLUMN `', REPLACE(column_name_value, '`', '``'),
            '` ', column_definition_value
        );
        PREPARE migration_statement FROM @migration_sql;
        EXECUTE migration_statement;
        DEALLOCATE PREPARE migration_statement;
    END IF;
END$$

CALL add_column_if_missing('users', 'display_name', 'VARCHAR(100) NULL')$$

DROP PROCEDURE add_column_if_missing$$

DELIMITER ;

SET @legacy_hospital_id = (SELECT MIN(hospital_id) FROM hospitals);

UPDATE doctors
SET hospital_id = @legacy_hospital_id
WHERE hospital_id IS NULL AND @legacy_hospital_id IS NOT NULL;

UPDATE patients
SET hospital_id = @legacy_hospital_id
WHERE hospital_id IS NULL AND @legacy_hospital_id IS NOT NULL;

UPDATE users u
JOIN doctors d ON d.user_id = u.user_id
SET u.hospital_id = d.hospital_id
WHERE u.role = 'Doctor' AND u.hospital_id IS NULL AND d.hospital_id IS NOT NULL;

UPDATE users u
JOIN patients p ON p.user_id = u.user_id
SET u.hospital_id = p.hospital_id
WHERE u.role = 'Patient' AND u.hospital_id IS NULL AND p.hospital_id IS NOT NULL;

UPDATE users
SET hospital_id = @legacy_hospital_id
WHERE role = 'Admin' AND hospital_id IS NULL AND @legacy_hospital_id IS NOT NULL;

UPDATE users
SET display_name = SUBSTRING_INDEX(email, '@', 1)
WHERE role IN ('Admin', 'Receptionist')
  AND (display_name IS NULL OR display_name = '');
