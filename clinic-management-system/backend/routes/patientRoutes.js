const express = require("express");
const router = express.Router();
const { authorizeRoles } = require("../middleware/authMiddleware");

const {
    getPatients,
    getPatientById,
    getPatientMedicalHistory,
    deletePatient
} = require("../controllers/patientController");

router.get("/", getPatients);
router.get("/:id/medical-history", getPatientMedicalHistory);
router.get("/:id", getPatientById);
router.delete("/:id", authorizeRoles("Admin"), deletePatient);

module.exports = router;
