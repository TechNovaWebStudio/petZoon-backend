const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Comment, Post, Short } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");
const notificationService = require("../services/notification.service");

async function getTargetModel(targetType) {
  return targetType === "post" ? Post : Short;
}

async function assertTargetExists(targetType, targetId) {
  const Model = await getTargetModel(targetType);
  const target = await Model.findOne({ _id: targetId, isDeleted: false });
  if (!target) throw ApiError.notFound(`${targetType === "post" ? "Post" : "Short"} not found.`);
  return target;
}

// GET /api/v1/:targetType/:targetId/comments (guest-accessible)
const listComments = asyncHandler(async (req, res) => {
  const { targetType, targetId } = req.params;
  const { page, limit, skip } = getPagination(req.query);

  const filter = { targetType, targetId, parentComment: null, isDeleted: false };
  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .populate("createdBy", "username fullName avatar role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Comment.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Comments fetched.", comments, buildPaginationMeta({ page, limit, total }));
});

// GET /api/v1/comments/:commentId/replies (guest-accessible)
const listReplies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { parentComment: req.params.commentId, isDeleted: false };

  const [replies, total] = await Promise.all([
    Comment.find(filter)
      .populate("createdBy", "username fullName avatar role")
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit),
    Comment.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Replies fetched.", replies, buildPaginationMeta({ page, limit, total }));
});

// POST /api/v1/:targetType/:targetId/comments (requires login)
const createComment = asyncHandler(async (req, res) => {
  const { targetType, targetId } = req.params;
  const target = await assertTargetExists(targetType, targetId);

  const comment = await Comment.create({
    targetType,
    targetId,
    text: req.body.text,
    createdBy: req.user._id,
  });

  target.commentsCount += 1;
  await target.save();

  await notificationService.notify({
    recipient: target.createdBy,
    sender: req.user._id,
    type: "comment",
    targetType,
    targetId: target._id,
    message: `${req.user.username} commented on your ${targetType}.`,
    io: req.app.get("io"),
  });

  return apiResponse(res, 201, "Comment added.", { comment });
});

// POST /api/v1/comments/:commentId/replies (requires login)
const replyToComment = asyncHandler(async (req, res) => {
  const parent = await Comment.findOne({ _id: req.params.commentId, isDeleted: false });
  if (!parent) throw ApiError.notFound("Comment not found.");

  const reply = await Comment.create({
    targetType: parent.targetType,
    targetId: parent.targetId,
    parentComment: parent._id,
    text: req.body.text,
    createdBy: req.user._id,
  });

  parent.repliesCount += 1;
  await parent.save();

  await notificationService.notify({
    recipient: parent.createdBy,
    sender: req.user._id,
    type: "reply",
    targetType: parent.targetType,
    targetId: parent.targetId,
    message: `${req.user.username} replied to your comment.`,
    io: req.app.get("io"),
  });

  return apiResponse(res, 201, "Reply added.", { reply });
});

// DELETE /api/v1/comments/:commentId (owner or super_admin)
const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId);
  if (!comment || comment.isDeleted) throw ApiError.notFound("Comment not found.");
  if (!comment.createdBy.equals(req.user._id) && req.user.role !== "super_admin") {
    throw ApiError.forbidden("You can only delete your own comments.");
  }

  comment.isDeleted = true;
  comment.deletedAt = new Date();
  await comment.save();

  if (!comment.parentComment) {
    const Model = await getTargetModel(comment.targetType);
    await Model.updateOne({ _id: comment.targetId }, { $inc: { commentsCount: -1 } });
  } else {
    await Comment.updateOne({ _id: comment.parentComment }, { $inc: { repliesCount: -1 } });
  }

  return apiResponse(res, 200, "Comment deleted.");
});

module.exports = { listComments, listReplies, createComment, replyToComment, deleteComment };
