const router = require("express").Router();
const breederController = require("../controllers/breeder.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { ROLES } = require("../constants");

// Guest-accessible
router.get("/", optionalAuth, breederController.listBreeders);

// Breeder-only analytics — must be registered BEFORE "/:id" or it gets shadowed.
router.get("/me/analytics", requireAuth, restrictTo(ROLES.BREEDER), breederController.getMyAnalytics);

router.get("/:id", optionalAuth, breederController.getBreederProfile);

// Requires login (per spec: guest clicking "Contact" -> 401)
router.get("/:id/contact", requireAuth, breederController.getBreederContact);

module.exports = router;
