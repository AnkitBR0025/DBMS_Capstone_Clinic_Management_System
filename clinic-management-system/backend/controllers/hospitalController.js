const bcrypt = require("bcryptjs");
const db = require("../config/db");
const asyncHandler = require("../middleware/asyncHandler");

const validEmail = (email) => typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
const validName = (name) => typeof name === "string" && name.trim().length > 0 && name.trim().length <= 100;

const createHospitalAccount = asyncHandler(async (req, res) => {
    const { name, address, phone, email, admin_name, admin_email, admin_password } = req.body;
    if (!name?.trim() || !validName(admin_name) || !validEmail(admin_email) ||
        typeof admin_password !== "string" || admin_password.length < 8) {
        return res.status(400).json({ message: "Hospital name, administrator name/email, and an 8-character password are required" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const normalizedEmail = admin_email.trim().toLowerCase();
        const normalizedHospitalName = name.trim();
        const [existingHospital] = await connection.query(
            "SELECT hospital_id FROM hospitals WHERE LOWER(TRIM(name)) = LOWER(?) LIMIT 1",
            [normalizedHospitalName]
        );
        if (existingHospital.length) {
            await connection.rollback();
            return res.status(409).json({ message: "A hospital with this name already exists. Manage its administrator in the list below." });
        }
        const [existing] = await connection.query("SELECT user_id FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
        if (existing.length) {
            await connection.rollback();
            return res.status(409).json({ message: "A login account with this email already exists" });
        }
        const [existingHospitals] = await connection.query("SELECT hospital_id FROM hospitals LIMIT 1");
        const [hospital] = await connection.query(
            "INSERT INTO hospitals (name, address, phone, email) VALUES (?, ?, ?, ?)",
            [normalizedHospitalName, address?.trim() || null, phone?.trim() || null, email?.trim().toLowerCase() || null]
        );
        if (!existingHospitals.length) {
            await connection.query(
                "UPDATE doctors SET hospital_id = ? WHERE hospital_id IS NULL",
                [hospital.insertId]
            );
            await connection.query(
                "UPDATE patients SET hospital_id = ? WHERE hospital_id IS NULL",
                [hospital.insertId]
            );
            await connection.query(
                `UPDATE users u JOIN doctors d ON d.user_id = u.user_id
                 SET u.hospital_id = d.hospital_id
                 WHERE u.role = 'Doctor' AND u.hospital_id IS NULL`
            );
            await connection.query(
                `UPDATE users u JOIN patients p ON p.user_id = u.user_id
                 SET u.hospital_id = p.hospital_id
                 WHERE u.role = 'Patient' AND u.hospital_id IS NULL`
            );
            await connection.query(
                "UPDATE users SET hospital_id = ? WHERE role = 'Admin' AND hospital_id IS NULL",
                [hospital.insertId]
            );
        }
        const passwordHash = await bcrypt.hash(admin_password, 12);
        await connection.query(
            "INSERT INTO users (email, password_hash, role, hospital_id, display_name) VALUES (?, ?, 'Admin', ?, ?)",
            [normalizedEmail, passwordHash, hospital.insertId, admin_name.trim()]
        );
        await connection.commit();
        res.status(201).json({
            success: true,
            message: "Hospital and hospital administrator created",
            hospitalId: hospital.insertId,
            adminName: admin_name.trim(),
            adminEmail: normalizedEmail
        });
    } catch (error) {
        await connection.rollback();
        if (error.code === "ER_DUP_ENTRY" && error.message.includes("uq_hospitals_name")) {
            return res.status(409).json({ message: "A hospital with this name already exists. Manage its administrator in the list below." });
        }
        throw error;
    } finally {
        connection.release();
    }
});

const getHospitals = asyncHandler(async (req, res) => {
    const [hospitals] = await db.query(`
        SELECT h.hospital_id, h.name, h.address, h.phone, h.email, h.is_active, h.created_at,
               u.user_id AS admin_user_id, u.display_name AS admin_name,
               u.email AS admin_email, u.is_active AS admin_active, u.created_at AS admin_created_at,
               (SELECT COUNT(*) FROM users candidate_admin
                WHERE candidate_admin.hospital_id = h.hospital_id
                  AND candidate_admin.role = 'Admin' AND candidate_admin.is_active = TRUE) AS active_admin_count
        FROM hospitals h
        LEFT JOIN users u ON u.user_id = (
            SELECT MAX(candidate_admin.user_id)
            FROM users candidate_admin
            WHERE candidate_admin.hospital_id = h.hospital_id AND candidate_admin.role = 'Admin'
        )
        ORDER BY h.hospital_id DESC
    `);
    res.json({ success: true, data: hospitals });
});

const updateHospitalAdmin = asyncHandler(async (req, res) => {
    const { hospitalId } = req.params;
    const { name, email, password, is_active } = req.body;
    if (!validName(name) || !validEmail(email) || (password && password.length < 8) ||
        (is_active !== undefined && typeof is_active !== "boolean")) {
        return res.status(400).json({ message: "Enter a valid name, email, optional password of at least 8 characters, and status" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [admins] = await connection.query(
            "SELECT user_id FROM users WHERE hospital_id = ? AND role = 'Admin' ORDER BY user_id DESC LIMIT 1 FOR UPDATE",
            [hospitalId]
        );
        if (!admins.length) {
            await connection.rollback();
            return res.status(404).json({ message: "Hospital administrator not found" });
        }
        const [emailConflicts] = await connection.query(
            "SELECT user_id FROM users WHERE email = ? AND user_id <> ? LIMIT 1",
            [normalizedEmail, admins[0].user_id]
        );
        if (emailConflicts.length) {
            await connection.rollback();
            return res.status(409).json({ message: "A login account with this email already exists" });
        }
        const updates = ["display_name = ?", "email = ?", "is_active = ?"];
        const values = [name.trim(), normalizedEmail, is_active !== false];
        if (password) {
            updates.push("password_hash = ?");
            values.push(await bcrypt.hash(password, 12));
        }
        values.push(admins[0].user_id);
        await connection.query(`UPDATE users SET ${updates.join(", ")} WHERE user_id = ?`, values);
        await connection.commit();
        res.json({ success: true, message: "Hospital administrator updated" });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

const deactivateHospitalAdmin = asyncHandler(async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [admins] = await connection.query(
            "SELECT user_id FROM users WHERE hospital_id = ? AND role = 'Admin' ORDER BY user_id DESC LIMIT 1 FOR UPDATE",
            [req.params.hospitalId]
        );
        if (!admins.length) {
            await connection.rollback();
            return res.status(404).json({ message: "Hospital administrator not found" });
        }
        const [result] = await connection.query(
            "UPDATE users SET is_active = FALSE WHERE user_id = ? AND is_active = TRUE",
            [admins[0].user_id]
        );
        if (!result.affectedRows) {
            await connection.rollback();
            return res.status(409).json({ message: "Hospital administrator is already inactive" });
        }
        await connection.commit();
        res.json({ success: true, message: "Administrator access deactivated; account history was retained" });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

const createReceptionist = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    if (!name?.trim() || !validEmail(email) || typeof password !== "string" || password.length < 8) {
        return res.status(400).json({ message: "Name, email and an 8-character password are required" });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [existing] = await connection.query("SELECT user_id FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
        if (existing.length) {
            await connection.rollback();
            return res.status(409).json({ message: "A login account with this email already exists" });
        }
        const passwordHash = await bcrypt.hash(password, 12);
        const [user] = await connection.query(
            "INSERT INTO users (email, password_hash, role, hospital_id, display_name) VALUES (?, ?, 'Receptionist', ?, ?)",
            [normalizedEmail, passwordHash, req.user.hospitalId, name.trim()]
        );
        await connection.commit();
        res.status(201).json({
            success: true,
            message: "Receptionist login created",
            receptionist: { userId: user.insertId, name: name.trim(), email: normalizedEmail }
        });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

const getReceptionists = asyncHandler(async (req, res) => {
    const [users] = await db.query(
        "SELECT user_id, display_name, email, is_active, created_at FROM users WHERE role = 'Receptionist' AND hospital_id = ? ORDER BY user_id DESC",
        [req.user.hospitalId]
    );
    res.json({ success: true, data: users });
});

const deactivateReceptionist = asyncHandler(async (req, res) => {
    const [result] = await db.query(
        "UPDATE users SET is_active = FALSE WHERE user_id = ? AND role = 'Receptionist' AND hospital_id = ? AND is_active = TRUE",
        [req.params.id, req.user.hospitalId]
    );
    if (!result.affectedRows) {
        const [users] = await db.query(
            "SELECT user_id FROM users WHERE user_id = ? AND role = 'Receptionist' AND hospital_id = ?",
            [req.params.id, req.user.hospitalId]
        );
        if (!users.length) return res.status(404).json({ message: "Receptionist not found" });
        return res.status(409).json({ message: "Receptionist access is already inactive" });
    }
    res.json({ success: true, message: "Receptionist access deactivated; account history was retained" });
});

const getBeds = asyncHandler(async (req, res) => {
    const [beds] = await db.query(`
        SELECT b.*,
               ba.allocation_id, ba.patient_id, p.name AS patient_name,
               ba.allocated_at, ba.notes
        FROM beds b
        LEFT JOIN bed_allocations ba ON ba.bed_id = b.bed_id AND ba.status = 'Active'
        LEFT JOIN patients p ON p.patient_id = ba.patient_id
        WHERE b.hospital_id = ? ORDER BY b.bed_number
    `, [req.user.hospitalId]);
    res.json({ success: true, data: beds });
});

const addBed = asyncHandler(async (req, res) => {
    const { bed_number, ward, bed_type } = req.body;
    if (!bed_number?.trim()) return res.status(400).json({ message: "Bed number is required" });
    await db.query(
        "INSERT INTO beds (hospital_id, bed_number, ward, bed_type) VALUES (?, ?, ?, ?)",
        [req.user.hospitalId, bed_number.trim(), ward?.trim() || null, bed_type?.trim() || "General"]
    );
    res.status(201).json({ success: true, message: "Bed added" });
});

const allocateBed = asyncHandler(async (req, res) => {
    const { bed_id, patient_id, notes } = req.body;
    if (!bed_id || !patient_id) return res.status(400).json({ message: "Bed and patient are required" });
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [beds] = await connection.query(
            "SELECT bed_id, status FROM beds WHERE bed_id = ? AND hospital_id = ? FOR UPDATE",
            [bed_id, req.user.hospitalId]
        );
        if (!beds.length) {
            await connection.rollback();
            return res.status(404).json({ message: "Bed not found" });
        }
        if (beds[0].status !== "Available") {
            await connection.rollback();
            return res.status(409).json({ message: "This bed is not available" });
        }
        const [patients] = await connection.query(
            "SELECT patient_id FROM patients WHERE patient_id = ? AND hospital_id = ? FOR UPDATE",
            [patient_id, req.user.hospitalId]
        );
        if (!patients.length) {
            await connection.rollback();
            return res.status(404).json({ message: "Patient not found in this hospital" });
        }
        await connection.query(
            `INSERT INTO bed_allocations
             (bed_id, patient_id, hospital_id, allocated_by, status, notes)
             VALUES (?, ?, ?, ?, 'Active', ?)`,
            [bed_id, patient_id, req.user.hospitalId, req.user.id, notes?.trim() || null]
        );
        await connection.query("UPDATE beds SET status = 'Occupied' WHERE bed_id = ?", [bed_id]);
        await connection.commit();
        res.status(201).json({ success: true, message: "Bed allocated successfully" });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

const releaseBed = asyncHandler(async (req, res) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const [allocations] = await connection.query(
            `SELECT ba.allocation_id, ba.bed_id FROM bed_allocations ba
             JOIN beds b ON b.bed_id = ba.bed_id
             WHERE ba.allocation_id = ? AND ba.hospital_id = ? AND ba.status = 'Active' FOR UPDATE`,
            [req.params.id, req.user.hospitalId]
        );
        if (!allocations.length) {
            await connection.rollback();
            return res.status(404).json({ message: "Active bed allocation not found" });
        }
        await connection.query(
            "UPDATE bed_allocations SET status = 'Released', released_at = CURRENT_TIMESTAMP WHERE allocation_id = ?",
            [req.params.id]
        );
        await connection.query("UPDATE beds SET status = 'Available' WHERE bed_id = ?", [allocations[0].bed_id]);
        await connection.commit();
        res.json({ success: true, message: "Bed released successfully" });
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
});

module.exports = {
    createHospitalAccount,
    getHospitals,
    updateHospitalAdmin,
    deactivateHospitalAdmin,
    createReceptionist,
    getReceptionists,
    deactivateReceptionist,
    getBeds,
    addBed,
    allocateBed,
    releaseBed
};
