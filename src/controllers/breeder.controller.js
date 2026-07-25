const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Breeder, Post, Short, Like, Share, Report } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");

// GET /api/v1/breeders (guest-accessible)
const listBreeders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { isSuspended: false };
  if (req.query.q) filter.$text = { $search: req.query.q };
  if (req.query.state) filter["location.state"] = req.query.state;
  if (req.query.verified === "true") filter.isVerified = true;

  const [breeders, total] = await Promise.all([
    Breeder.find(filter).populate("user", "username fullName avatar").skip(skip).limit(limit).sort({ createdAt: -1 }),
    Breeder.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Breeders fetched.", breeders, buildPaginationMeta({ page, limit, total }));
});

// GET /api/v1/breeders/:id (guest-accessible)
const getBreederProfile = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findById(req.params.id).populate("user", "username fullName avatar");
  if (!breeder || breeder.isSuspended) throw ApiError.notFound("Breeder not found.");
  return apiResponse(res, 200, "Breeder profile fetched.", { breeder });
});

// GET /api/v1/breeders/:id/contact  (requires login — guests get 401 per spec)
const getBreederContact = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findById(req.params.id);
  if (!breeder || breeder.isSuspended) throw ApiError.notFound("Breeder not found.");

  return apiResponse(res, 200, "Contact details revealed.", {
    phone: breeder.contact.phone,
    whatsapp: breeder.contact.whatsapp || null,
  });
});

// GET /api/v1/breeders/me/analytics  (breeder only)
const getMyAnalytics = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findOne({ user: req.user._id });
  if (!breeder) throw ApiError.notFound("Breeder profile not found.");

  const [postCount, shortCount, postLikes, shortLikes, postShares, postViewsAgg, reportsCount] = await Promise.all([
    Post.countDocuments({ createdBy: req.user._id, isDeleted: false }),
    Short.countDocuments({ createdBy: req.user._id, isDeleted: false }),
    Like.countDocuments({ targetType: "post", targetId: { $in: await Post.find({ createdBy: req.user._id }).distinct("_id") } }),
    Like.countDocuments({ targetType: "short", targetId: { $in: await Short.find({ createdBy: req.user._id }).distinct("_id") } }),
    Share.countDocuments({ targetType: "post", targetId: { $in: await Post.find({ createdBy: req.user._id }).distinct("_id") } }),
    Post.aggregate([{ $match: { createdBy: req.user._id } }, { $group: { _id: null, totalViews: { $sum: "$viewsCount" } } }]),
    Report.countDocuments({ targetType: { $in: ["post", "short"] }, targetId: { $in: await Post.find({ createdBy: req.user._id }).distinct("_id") } }),
  ]);

  return apiResponse(res, 200, "Analytics fetched.", {
    followers: breeder.followersCount,
    posts: postCount,
    shorts: shortCount,
    likes: postLikes + shortLikes,
    shares: postShares,
    views: postViewsAgg[0]?.totalViews || 0,
    reports: reportsCount,
  });
});

module.exports = { listBreeders, getBreederProfile, getBreederContact, getMyAnalytics };
