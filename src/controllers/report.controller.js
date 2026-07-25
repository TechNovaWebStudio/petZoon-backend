const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Report, Post, Short, Comment } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

const TARGET_MODELS = { post: Post, short: Short, comment: Comment };

// POST /api/v1/:targetType/:targetId/report (requires login)
const createReport = asyncHandler(async (req, res) => {
  const { targetType, targetId } = req.params;
  const Model = TARGET_MODELS[targetType];
  if (!Model) throw ApiError.badRequest("Invalid report target type.");

  const target = await Model.findOne({ _id: targetId, isDeleted: false });
  if (!target) throw ApiError.notFound("Content not found.");

  const existing = await Report.findOne({ reportedBy: req.user._id, targetType, targetId });
  if (existing) throw ApiError.conflict("You already reported this content.");

  const report = await Report.create({
    reportedBy: req.user._id,
    targetType,
    targetId,
    reason: req.body.reason,
    details: req.body.details,
  });

  target.reportsCount = (target.reportsCount || 0) + 1;
  await target.save();

  return apiResponse(res, 201, "Report submitted. Our team will review it shortly.", { report });
});

// GET /api/v1/reports/mine (requires login)
const getMyReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { reportedBy: req.user._id };
  const [reports, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Report.countDocuments(filter),
  ]);
  return apiResponse(res, 200, "Your reports fetched.", reports, buildPaginationMeta({ page, limit, total }));
});

module.exports = { createReport, getMyReports };
