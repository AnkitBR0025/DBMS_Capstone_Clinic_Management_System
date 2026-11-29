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
        SELECT 1
        FROM information_schema.columns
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

CALL add_column_if_missing('patients', 'user_id', 'INT NULL')$$
CALL add_column_if_missing('patients', 'mobile', 'VARCHAR(15) NULL')$$
CALL add_column_if_missing('patients', 'date_of_birth', 'DATE NULL')$$
CALL add_column_if_missing('doctors', 'user_id', 'INT NULL')$$
CALL add_column_if_missing('appointments', 'reason_for_visit', 'VARCHAR(255) NULL')$$

DROP PROCEDURE add_column_if_missing$$

DROP PROCEDURE IF EXISTS add_unique_index_if_missing$$
CREATE PROCEDURE add_unique_index_if_missing(
    IN table_name_value VARCHAR(64),
    IN index_name_value VARCHAR(64),
    IN column_name_value VARCHAR(64)
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = table_name_value
          AND index_name = index_name_value
    ) THEN
        SET @migration_sql = CONCAT(
            'ALTER TABLE `', REPLACE(table_name_value, '`', '``'),
            '` ADD UNIQUE INDEX `', REPLACE(index_name_value, '`', '``'),
            '` (`', REPLACE(column_name_value, '`', '``'), '`)'
        );
        PREPARE migration_statement FROM @migration_sql;
        EXECUTE migration_statement;
        DEALLOCATE PREPARE migration_statement;
    END IF;
END$$

CALL add_unique_index_if_missing('patients', 'uq_patients_user_id', 'user_id')$$
CALL add_unique_index_if_missing('doctors', 'uq_doctors_user_id', 'user_id')$$

DROP PROCEDURE add_unique_index_if_missing$$

DROP PROCEDURE IF EXISTS add_fk_if_missing$$
CREATE PROCEDURE add_fk_if_missing(
    IN table_name_value VARCHAR(64),
    IN constraint_name_value VARCHAR(64),
    IN constraint_definition_value VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.table_constraints
        WHERE constraint_schema = DATABASE()
          AND table_name = table_name_value
          AND constraint_name = constraint_name_value
          AND constraint_type = 'FOREIGN KEY'
    ) THEN
        SET @migration_sql = CONCAT(
            'ALTER TABLE `', REPLACE(table_name_value, '`', '``'),
            '` ADD CONSTRAINT `', REPLACE(constraint_name_value, '`', '``'),
            '` ', constraint_definition_value
        );
        PREPARE migration_statement FROM @migration_sql;
        EXECUTE migration_statement;
        DEALLOCATE PREPARE migration_statement;
    END IF;
END$$

CALL add_fk_if_missing(
    'patients',
    'fk_patient_user',
    'FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL'
)$$
CALL add_fk_if_missing(
    'doctors',
    'fk_doctor_user',
    'FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL'
)$$

DROP PROCEDURE add_fk_if_missing$$

CREATE TABLE IF NOT EXISTS doctor_blocked_slots (
    block_id INT PRIMARY KEY AUTO_INCREMENT,
    doctor_id INT NOT NULL,
    blocked_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    reason VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_blocked_slot_doctor FOREIGN KEY (doctor_id)
        REFERENCES doctors(doctor_id) ON DELETE CASCADE,
    CONSTRAINT chk_blocked_slot_time CHECK (start_time < end_time),
    INDEX idx_blocked_slot_doctor_date (doctor_id, blocked_date)
) ENGINE=InnoDB$$

DELIMITER ;
