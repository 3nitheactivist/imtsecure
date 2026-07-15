const { Router } = require("express");
const { list, getById, create, update, addUpdate } = require("../controllers/incidentController");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = Router();

router.use(authenticateToken);

const canManage = authorizeRoles("ADMIN", "SECURITY_OPERATIONS", "INTELLIGENCE_TRAINING");

router.get("/", list);
router.get("/:id", getById);
router.post("/", create);
router.put("/:id", canManage, update);
router.post("/:id/updates", canManage, addUpdate);

module.exports = router;
