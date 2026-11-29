require("dotenv").config();

const fs = require("node:fs");
const path = require("node:path");
const db = require("../config/db");

const csvPath = path.resolve(__dirname, "../../database/kaggle_healthcare_patients_200.csv");

const parseCsv = (text) => {
    const source = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    for (let index = 0; index < source.length; index += 1) {
        const character = source[index];
        if (quoted) {
            if (character === '"' && source[index + 1] === '"') {
                field += '"';
                index += 1;
            } else if (character === '"') {
                quoted = false;
            } else {
                field += character;
            }
        } else if (character === '"' && field.length === 0) {
            quoted = true;
        } else if (character === ",") {
            row.push(field);
            field = "";
        } else if (character === "\n" || character === "\r") {
            if (character === "\r" && source[index + 1] === "\n") index += 1;
            row.push(field);
            if (row.some((value) => value.length > 0)) rows.push(row);
            row = [];
            field = "";
        } else {
            field += character;
        }
    }

    if (field.length || row.length) {
        row.push(field);
        rows.push(row);
    }

    const headers = rows.shift()?.map((header, index) => (
        index === 0 ? header.replace(/^\uFEFF/, "") : header
    ));
    if (!headers || !rows.length) throw new Error("The Kaggle patient CSV is empty or invalid.");

    return rows.map((values) => Object.fromEntries(
        headers.map((header, index) => [header, values[index] || ""])
    ));
};

async function importPatients() {
    if (!fs.existsSync(csvPath)) {
        throw new Error(`Dataset file not found: ${csvPath}`);
    }

    const records = parseCsv(fs.readFileSync(csvPath, "utf8"));
    if (records.length < 200) {
        throw new Error(`Expected at least 200 dataset rows; found ${records.length}.`);
    }
    const patients = records.slice(0, 200);
    const requiredColumns = ["Name", "Age", "Gender", "Blood Type"];
    if (requiredColumns.some((column) => !Object.prototype.hasOwnProperty.call(patients[0], column))) {
        throw new Error("The Kaggle CSV is missing required patient columns.");
    }

    const [hospitals] = await db.query("SELECT hospital_id FROM hospitals ORDER BY hospital_id LIMIT 1");
    if (!hospitals.length) {
        throw new Error("Create a hospital in the SuperAdmin dashboard before importing demo patients.");
    }
    const hospitalId = hospitals[0].hospital_id;
    const connection = await db.getConnection();
    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    try {
        await connection.beginTransaction();
        for (const [index, patient] of patients.entries()) {
            const name = patient.Name.trim();
            const age = Number(patient.Age);
            const gender = patient.Gender.trim();
            const bloodGroup = patient["Blood Type"].trim();
            if (!name || !Number.isInteger(age) || age < 0 || age > 130 ||
                !["Male", "Female", "Other"].includes(gender) ||
                !["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(bloodGroup)) {
                throw new Error(`Invalid patient data on CSV row ${index + 2}.`);
            }

            const email = `kaggle-demo-${String(index + 1).padStart(3, "0")}@example.test`;
            const [existing] = await connection.query(
                "SELECT patient_id, name, age, gender, blood_group FROM patients WHERE hospital_id = ? AND email = ? LIMIT 1",
                [hospitalId, email]
            );
            if (existing.length) {
                const current = existing[0];
                if (current.name !== name || Number(current.age) !== age ||
                    current.gender !== gender || current.blood_group !== bloodGroup) {
                    await connection.query(
                        `UPDATE patients SET name = ?, age = ?, gender = ?, blood_group = ?
                         WHERE patient_id = ? AND hospital_id = ?`,
                        [name, age, gender, bloodGroup, current.patient_id, hospitalId]
                    );
                    updated += 1;
                } else {
                    skipped += 1;
                }
                continue;
            }

            await connection.query(
                `INSERT INTO patients
                 (hospital_id, name, age, gender, blood_group, email)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [hospitalId, name, age, gender, bloodGroup, email]
            );
            inserted += 1;
        }
        await connection.commit();
        console.log(`Kaggle demo patient import complete: ${inserted} inserted, ${updated} updated, ${skipped} unchanged.`);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

if (require.main === module) {
    importPatients()
        .catch((error) => {
            console.error(`Patient import failed: ${error.message}`);
            process.exitCode = 1;
        })
        .finally(() => db.end());
}

module.exports = { parseCsv };
