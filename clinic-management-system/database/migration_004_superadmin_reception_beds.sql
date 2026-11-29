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

CALL add_column_if_missing('users', 'hospital_id', 'INT NULL')$$
CALL add_column_if_missing('patients', 'hospital_id', 'INT NULL')$$
CALL add_column_if_missing('doctors', 'hospital_id', 'INT NULL')$$
CALL add_column_if_missing('appointments', 'rejection_note', 'VARCHAR(500) NULL')$$

DROP PROCEDURE add_column_if_missing$$

CREATE TABLE IF NOT EXISTS hospitals (
    hospital_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    address VARCHAR(255),
    phone VARCHAR(20),
    email VARCHAR(254),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB$$

CREATE TABLE IF NOT EXISTS beds (
    bed_id INT PRIMARY KEY AUTO_INCREMENT,
    hospital_id INT NOT NULL,
    bed_number VARCHAR(30) NOT NULL,
    ward VARCHAR(80),
    bed_type VARCHAR(50) NOT NULL DEFAULT 'General',
    status VARCHAR(20) NOT NULL DEFAULT 'Available',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bed_hospital FOREIGN KEY (hospital_id)
        REFERENCES hospitals(hospital_id) ON DELETE CASCADE,
    CONSTRAINT uq_hospital_bed UNIQUE (hospital_id, bed_number),
    CONSTRAINT chk_bed_status CHECK (status IN ('Available', 'Occupied', 'Maintenance'))
) ENGINE=InnoDB$$

CREATE TABLE IF NOT EXISTS bed_allocations (
    allocation_id INT PRIMARY KEY AUTO_INCREMENT,
    bed_id INT NOT NULL,
    patient_id INT NOT NULL,
    hospital_id INT NOT NULL,
    allocated_by INT NOT NULL,
    allocated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    released_at TIMESTAMP NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Active',
    notes VARCHAR(500),
    CONSTRAINT fk_allocation_bed FOREIGN KEY (bed_id)
        REFERENCES beds(bed_id) ON DELETE RESTRICT,
    CONSTRAINT fk_allocation_patient FOREIGN KEY (patient_id)
        REFERENCES patients(patient_id) ON DELETE RESTRICT,
    CONSTRAINT fk_allocation_hospital FOREIGN KEY (hospital_id)
        REFERENCES hospitals(hospital_id) ON DELETE RESTRICT,
    CONSTRAINT fk_allocation_user FOREIGN KEY (allocated_by)
        REFERENCES users(user_id) ON DELETE RESTRICT,
    CONSTRAINT chk_allocation_status CHECK (status IN ('Active', 'Released'))
) ENGINE=InnoDB$$

DELIMITER ;

SET @role_constraint_name = (
    SELECT constraint_name
    FROM information_schema.table_constraints
    WHERE constraint_schema = DATABASE()
      AND table_name = 'users'
      AND constraint_name = 'chk_users_role'
      AND constraint_type = 'CHECK'
    LIMIT 1
);
SET @drop_role_constraint = IF(
    @role_constraint_name IS NULL,
    'SELECT 1',
    'ALTER TABLE users DROP CHECK chk_users_role'
);
PREPARE role_stmt FROM @drop_role_constraint;
EXECUTE role_stmt;
DEALLOCATE PREPARE role_stmt;

ALTER TABLE users ADD CONSTRAINT chk_users_role
    CHECK (role IN ('SuperAdmin', 'Admin', 'Doctor', 'Receptionist', 'Patient'));
