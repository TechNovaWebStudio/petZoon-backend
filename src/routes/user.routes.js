const router = require("express").Router();
const userController = require("../controllers/user.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { imageUpload, docUpload } = require("../middleware/upload");
const validateRequest = require("../middleware/validateRequest");
const { applyBreederValidator } = require("../validators/breeder.validators");
const { ROLES } = require("../constants");

// Guest-accessible
router.get("/", optionalAuth, userController.listUsers);
router.get("/:username", optionalAuth, userController.getUserByUsername);

// Authenticated user actions
router.patch("/me", requireAuth, userController.updateMyProfile);
router.patch("/me/avatar", requireAuth, imageUpload.single("avatar"), userController.updateMyAvatar);

router.post(
  "/me/upgrade-to-breeder",
  requireAuth,
  restrictTo(ROLES.USER),
  docUpload.fields([
    { name: "profileImage", maxCount: 1 },
    { name: "bannerImage", maxCount: 1 },
    { name: "governmentId", maxCount: 1 },
  ]),
  applyBreederValidator,
  validateRequest,
  userController.applyForBreeder
);
router.get("/me/breeder-application", requireAuth, userController.getMyBreederApplication);

router.get("/me/following", requireAuth, userController.getMyFollowedBreeders);
router.post("/breeders/:breederId/follow", requireAuth, restrictTo(ROLES.USER), userController.followBreeder);
router.delete("/breeders/:breederId/follow", requireAuth, restrictTo(ROLES.USER), userController.unfollowBreeder);

module.exports = router;
