const { Router } = require("express");
const { list, getById, create, update, addLog, remove } = require("../controllers/assetController");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = Router();

router.use(authenticateToken);

const canManage = authorizeRoles("ADMIN", "ADMINISTRATION");

router.get("/", list);
router.get("/:id", getById);
router.post("/", canManage, create);
router.put("/:id", canManage, update);
router.post("/:id/logs", canManage, addLog);
router.delete("/:id", canManage, remove);

module.exports = router;
