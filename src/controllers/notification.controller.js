const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Notification } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

// GET /api/v1/notifications (requires login)
const listMyNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { recipient: req.user._id };

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  return apiResponse(res, 200, "Notifications fetched.", notifications, {
    ...buildPaginationMeta({ page, limit, total }),
    unreadCount,
  });
});

// PATCH /api/v1/notifications/:id/read (requires login)
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, recipient: req.user._id });
  if (!notification) throw ApiError.notFound("Notification not found.");
  notification.isRead = true;
  await notification.save();
  return apiResponse(res, 200, "Notification marked as read.");
});

// PATCH /api/v1/notifications/read-all (requires login)
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  return apiResponse(res, 200, "All notifications marked as read.");
});

module.exports = { listMyNotifications, markAsRead, markAllAsRead };
