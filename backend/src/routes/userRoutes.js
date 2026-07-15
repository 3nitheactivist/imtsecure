const { Router } = require("express");
const { list, getById, create, update } = require("../controllers/userController");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("ADMIN"));

router.get("/", list);
router.get("/:id", getById);
router.post("/", create);
router.put("/:id", update);

module.exports = router;
