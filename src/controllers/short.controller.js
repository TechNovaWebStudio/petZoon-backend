const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Short, Like, Breeder } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");
const mediaService = require("../services/media.service");
const notificationService = require("../services/notification.service");
const { POST_STATUS, LIKE_TARGET_TYPE } = require("../constants");

const baseVisibleFilter = { status: POST_STATUS.PUBLISHED, isDeleted: false };

// GET /api/v1/shorts/feed (guest-accessible)
const getShortsFeed = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 50);
  const [shorts, total] = await Promise.all([
    Short.find(baseVisibleFilter)
      .populate("createdBy", "username fullName avatar role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Short.countDocuments(baseVisibleFilter),
  ]);
  return apiResponse(res, 200, "Shorts feed fetched.", shorts, buildPaginationMeta({ page, limit, total }));
});

// GET /api/v1/shorts/:id (guest-accessible)
const getShortById = asyncHandler(async (req, res) => {
  const short = await Short.findOne({ _id: req.params.id, ...baseVisibleFilter }).populate(
    "createdBy",
    "username fullName avatar role"
  );
  if (!short) throw ApiError.notFound("Short not found.");

  short.viewsCount += 1;
  await short.save();

  return apiResponse(res, 200, "Short fetched.", { short });
});

// POST /api/v1/shorts (breeder only)
const createShort = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("A video file is required.");

  const video = await mediaService.uploadBuffer(req.file.buffer, { folder: "shorts/videos", resourceType: "video" });

  const short = await Short.create({
    video,
    caption: req.body.caption,
    category: req.body.category || null,
    tags: req.body.tags ? String(req.body.tags).split(",").map((t) => t.trim().toLowerCase()) : [],
    createdBy: req.user._id,
  });

  await Breeder.updateOne({ user: req.user._id }, { $inc: { shortsCount: 1 } });

  return apiResponse(res, 201, "Short uploaded.", { short });
});

// DELETE /api/v1/shorts/:id (owner breeder, soft delete)
const deleteShort = asyncHandler(async (req, res) => {
  const short = await Short.findById(req.params.id);
  if (!short || short.isDeleted) throw ApiError.notFound("Short not found.");
  if (!short.createdBy.equals(req.user._id) && req.user.role !== "super_admin") {
    throw ApiError.forbidden("You can only delete your own shorts.");
  }

  short.isDeleted = true;
  short.deletedAt = new Date();
  short.status = POST_STATUS.DELETED;
  await short.save();

  await Breeder.updateOne({ user: short.createdBy }, { $inc: { shortsCount: -1 } });

  return apiResponse(res, 200, "Short deleted.");
});

// POST /api/v1/shorts/:id/like (requires login)
const likeShort = asyncHandler(async (req, res) => {
  const short = await Short.findOne({ _id: req.params.id, ...baseVisibleFilter });
  if (!short) throw ApiError.notFound("Short not found.");

  const existing = await Like.findOne({ user: req.user._id, targetType: LIKE_TARGET_TYPE.SHORT, targetId: short._id });
  if (existing) throw ApiError.conflict("You already liked this short.");

  await Like.create({ user: req.user._id, targetType: LIKE_TARGET_TYPE.SHORT, targetId: short._id });
  short.likesCount += 1;
  await short.save();

  await notificationService.notify({
    recipient: short.createdBy,
    sender: req.user._id,
    type: "like",
    targetType: "short",
    targetId: short._id,
    message: `${req.user.username} liked your short.`,
    io: req.app.get("io"),
  });

  return apiResponse(res, 200, "Short liked.", { likesCount: short.likesCount });
});

// DELETE /api/v1/shorts/:id/like
const unlikeShort = asyncHandler(async (req, res) => {
  const short = await Short.findById(req.params.id);
  if (!short) throw ApiError.notFound("Short not found.");

  const deleted = await Like.findOneAndDelete({
    user: req.user._id,
    targetType: LIKE_TARGET_TYPE.SHORT,
    targetId: short._id,
  });
  if (!deleted) throw ApiError.badRequest("You have not liked this short.");

  short.likesCount = Math.max(0, short.likesCount - 1);
  await short.save();

  return apiResponse(res, 200, "Short unliked.", { likesCount: short.likesCount });
});

module.exports = { getShortsFeed, getShortById, createShort, deleteShort, likeShort, unlikeShort };
