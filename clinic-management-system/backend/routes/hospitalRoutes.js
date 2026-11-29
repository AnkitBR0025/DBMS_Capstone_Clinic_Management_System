const express = require("express");
const { authenticate, authorizeRoles } = require("../middleware/authMiddleware");
const controller = require("../controllers/hospitalController");

const router = express.Router();

router.post("/hospitals", authenticate, authorizeRoles("SuperAdmin"), controller.createHospitalAccount);
router.get("/hospitals", authenticate, authorizeRoles("SuperAdmin"), controller.getHospitals);
router.put("/hospitals/:hospitalId/admin", authenticate, authorizeRoles("SuperAdmin"), controller.updateHospitalAdmin);
router.delete("/hospitals/:hospitalId/admin", authenticate, authorizeRoles("SuperAdmin"), controller.deactivateHospitalAdmin);

router.post("/admin/receptionists", authenticate, authorizeRoles("Admin"), controller.createReceptionist);
router.get("/admin/receptionists", authenticate, authorizeRoles("Admin"), controller.getReceptionists);
router.delete("/admin/receptionists/:id", authenticate, authorizeRoles("Admin"), controller.deactivateReceptionist);
router.get("/beds", authenticate, authorizeRoles("Receptionist"), controller.getBeds);
router.post("/beds", authenticate, authorizeRoles("Receptionist"), controller.addBed);
router.post("/beds/allocate", authenticate, authorizeRoles("Receptionist"), controller.allocateBed);
router.put("/beds/allocations/:id/release", authenticate, authorizeRoles("Receptionist"), controller.releaseBed);

module.exports = router;
