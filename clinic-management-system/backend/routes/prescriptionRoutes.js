const express = require("express");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");
const {
    listPrescriptions,
    getTreatmentPrescription,
    createPrescription
} = require("../controllers/prescriptionController");

const router = express.Router();

router.get("/", listPrescriptions);
router.get("/treatment/:treatmentId", getTreatmentPrescription);
router.post("/", authenticate, authorizeRoles("Doctor"), createPrescription);

module.exports = router;
