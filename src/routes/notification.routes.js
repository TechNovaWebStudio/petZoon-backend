const router = require("express").Router();
const notificationController = require("../controllers/notification.controller");
const { requireAuth } = require("../middleware/auth");

router.get("/", requireAuth, notificationController.listMyNotifications);
router.patch("/read-all", requireAuth, notificationController.markAllAsRead);
router.patch("/:id/read", requireAuth, notificationController.markAsRead);

module.exports = router;
