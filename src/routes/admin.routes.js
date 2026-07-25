const router = require("express").Router();
const adminController = require("../controllers/admin.controller");
const settingsController = require("../controllers/settings.controller");
const { requireAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { imageUpload } = require("../middleware/upload");
const validateRequest = require("../middleware/validateRequest");
const { rejectBreederValidator } = require("../validators/breeder.validators");
const { ROLES } = require("../constants");

// Every route below requires an authenticated Super Admin.
router.use(requireAuth, restrictTo(ROLES.SUPER_ADMIN));

// Dashboard
router.get("/dashboard", adminController.getDashboardOverview);

// User management
router.get("/users", adminController.listAllUsers);
router.patch("/users/:id/suspend", adminController.suspendUser);
router.patch("/users/:id/ban", adminController.banUser);
router.patch("/users/:id/reactivate", adminController.reactivateUser);
router.delete("/users/:id", adminController.deleteUser);
router.patch("/users/:id/restore", adminController.restoreUser);

// Breeder management
router.get("/breeder-applications", adminController.listBreederApplications);
router.patch("/breeder-applications/:id/approve", adminController.approveBreederApplication);
router.patch(
  "/breeder-applications/:id/reject",
  rejectBreederValidator,
  validateRequest,
  adminController.rejectBreederApplication
);
router.patch("/breeders/:id/verify", adminController.verifyBreeder);
router.patch("/breeders/:id/unverify", adminController.unverifyBreeder);
router.patch("/breeders/:id/suspend", adminController.suspendBreeder);

// Post / Shorts moderation
router.delete("/posts/:id", adminController.adminDeletePost);
router.patch("/posts/:id/hide", adminController.adminHidePost);
router.patch("/posts/:id/restore", adminController.adminRestorePost);
router.patch("/posts/:id/pin", adminController.adminPinPost);
router.delete("/shorts/:id", adminController.adminDeleteShort);
router.patch("/shorts/:id/hide", adminController.adminHideShort);
router.patch("/shorts/:id/restore", adminController.adminRestoreShort);

// Reports
router.get("/reports", adminController.listReports);
router.patch("/reports/:id/resolve", adminController.resolveReport);
router.patch("/reports/:id/dismiss", adminController.dismissReport);

// Advertisements
router.get("/advertisements", adminController.listAdvertisements);
router.post("/advertisements", imageUpload.single("image"), adminController.createAdvertisement);
router.patch("/advertisements/:id", imageUpload.single("image"), adminController.updateAdvertisement);
router.delete("/advertisements/:id", adminController.deleteAdvertisement);

// Banners
router.get("/banners", adminController.listBanners);
router.post("/banners", imageUpload.single("image"), adminController.createBanner);
router.delete("/banners/:id", adminController.deleteBanner);

// Notifications
router.post("/notifications/global", adminController.sendGlobalNotification);

// Settings
router.patch("/settings", imageUpload.single("logo"), settingsController.updateSettings);

// Security / audit
router.get("/activity-logs", adminController.listActivityLogs);
router.get("/login-history", adminController.loginHistory);
router.get("/device-sessions/:userId", adminController.listDeviceSessions);

module.exports = router;
