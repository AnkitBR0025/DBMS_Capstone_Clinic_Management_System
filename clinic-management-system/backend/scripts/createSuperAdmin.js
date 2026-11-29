require("dotenv").config();
const bcrypt = require("bcryptjs");
const db = require("../config/db");

async function createSuperAdmin() {
    const email = process.argv[2] || process.env.SUPER_ADMIN_EMAIL;
    const password = process.argv[3] || process.env.SUPER_ADMIN_PASSWORD;
    if (!email || !password) {
        throw new Error(
            "Provide email and password arguments or set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in backend/.env."
        );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
        throw new Error("Enter a valid email and a password of at least 12 characters.");
    }
    const normalizedEmail = email.trim().toLowerCase();
    const [existing] = await db.query("SELECT user_id FROM users WHERE email = ? LIMIT 1", [normalizedEmail]);
    if (existing.length) throw new Error("A user with this email already exists.");
    await db.query(
        "INSERT INTO users (email, password_hash, role, hospital_id) VALUES (?, ?, 'SuperAdmin', NULL)",
        [normalizedEmail, await bcrypt.hash(password, 12)]
    );
    console.log(`Created SuperAdmin account: ${normalizedEmail}`);
}

createSuperAdmin()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => db.end());
