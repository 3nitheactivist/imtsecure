const { Router } = require("express");
const { register, login, logout, me } = require("../controllers/authController");
const { authenticateToken } = require("../middleware/auth");

const router = Router();

// In practice, user creation should be gated behind an authenticated ADMIN
// (see authorizeRoles("ADMIN") once staff management/admin console exists).
// Left open for Phase 1 so the seeded admin can create the first accounts.
router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", authenticateToken, me);

module.exports = router;
