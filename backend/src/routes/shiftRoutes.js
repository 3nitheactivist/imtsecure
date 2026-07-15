const { Router } = require("express");
const { list, getById, create, update, remove } = require("../controllers/shiftController");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = Router();

router.use(authenticateToken);

const canManage = authorizeRoles("ADMIN", "SECURITY_OPERATIONS");

router.get("/", list);
router.get("/:id", getById);
router.post("/", canManage, create);
router.put("/:id", canManage, update);
router.delete("/:id", canManage, remove);

module.exports = router;
