const { Router } = require("express");
const { list, getById, create, update, remove } = require("../controllers/staffController");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = Router();

router.use(authenticateToken);

router.get("/", list);
router.get("/:id", getById);
router.post("/", authorizeRoles("ADMIN", "ADMINISTRATION"), create);
router.put("/:id", authorizeRoles("ADMIN", "ADMINISTRATION"), update);
router.delete("/:id", authorizeRoles("ADMIN", "ADMINISTRATION"), remove);

module.exports = router;
