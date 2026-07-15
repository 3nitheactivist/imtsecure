const { Router } = require("express");
const {
  incidentsSummary,
  staffSummary,
  shiftsSummary,
  assetsSummary,
  auditTrail,
} = require("../controllers/reportController");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = Router();

router.use(authenticateToken);
router.use(authorizeRoles("ADMIN", "MANAGEMENT"));

router.get("/incidents-summary", incidentsSummary);
router.get("/staff-summary", staffSummary);
router.get("/shifts-summary", shiftsSummary);
router.get("/assets-summary", assetsSummary);
router.get("/audit-trail", auditTrail);

module.exports = router;
