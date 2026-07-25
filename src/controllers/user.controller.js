const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { User, BreederApplication, Follow, Breeder } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");
const mediaService = require("../services/media.service");
const { BREEDER_APPLICATION_STATUS } = require("../constants");

// GET /api/v1/users/:username
const getUserByUsername = asyncHandler(async (req, res) => {
  const user = await User.findOne({ username: req.params.username.toLowerCase(), isDeleted: false });
  if (!user) throw ApiError.notFound("User not found.");
  return apiResponse(res, 200, "User fetched.", { user: user.toPublicJSON() });
});

// GET /api/v1/users  (guest-accessible directory/search)
const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { isDeleted: false };
  if (req.query.q) filter.$text = { $search: req.query.q };

  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  return apiResponse(
    res,
    200,
    "Users fetched.",
    users.map((u) => u.toPublicJSON()),
    buildPaginationMeta({ page, limit, total })
  );
});

// PATCH /api/v1/users/me
const updateMyProfile = asyncHandler(async (req, res) => {
  const allowedFields = ["fullName", "country", "state", "district"];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  return apiResponse(res, 200, "Profile updated.", { user: user.toPublicJSON() });
});

// PATCH /api/v1/users/me/avatar
const updateMyAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("Avatar image is required.");

  const user = await User.findById(req.user._id);
  const oldPublicId = user.avatar?.publicId;

  const uploaded = await mediaService.uploadBuffer(req.file.buffer, { folder: "avatars", resourceType: "image" });
  user.avatar = uploaded;
  await user.save();

  if (oldPublicId) await mediaService.deleteAsset(oldPublicId, "image");

  return apiResponse(res, 200, "Avatar updated.", { user: user.toPublicJSON() });
});

// POST /api/v1/users/me/upgrade-to-breeder
const applyForBreeder = asyncHandler(async (req, res) => {
  if (req.user.role !== "user") {
    throw ApiError.forbidden("Only regular users can apply to become a breeder.");
  }

  const existingPending = await BreederApplication.findOne({
    user: req.user._id,
    status: BREEDER_APPLICATION_STATUS.PENDING,
  });
  if (existingPending) throw ApiError.conflict("You already have a pending breeder application.");

  const files = req.files || {};
  const uploadIfPresent = async (fieldName, folder) => {
    if (!files[fieldName]?.[0]) return { url: null, publicId: null };
    return mediaService.uploadBuffer(files[fieldName][0].buffer, { folder, resourceType: "image" });
  };

  const [profileImage, bannerImage, governmentId] = await Promise.all([
    uploadIfPresent("profileImage", "breeder-applications/profile"),
    uploadIfPresent("bannerImage", "breeder-applications/banner"),
    uploadIfPresent("governmentId", "breeder-applications/gov-id"),
  ]);

  const application = await BreederApplication.create({
    user: req.user._id,
    businessName: req.body.businessName,
    experience: req.body.experience,
    specialization: req.body.specialization ? [].concat(req.body.specialization) : [],
    phone: req.body.phone,
    whatsapp: req.body.whatsapp,
    address: req.body.address,
    country: req.body.country,
    state: req.body.state,
    district: req.body.district,
    website: req.body.website,
    facebook: req.body.facebook,
    instagram: req.body.instagram,
    youtube: req.body.youtube,
    googleMap: req.body.googleMap,
    description: req.body.description,
    profileImage,
    bannerImage,
    governmentId,
  });

  return apiResponse(res, 201, "Breeder application submitted. Awaiting Super Admin approval.", { application });
});

// GET /api/v1/users/me/breeder-application
const getMyBreederApplication = asyncHandler(async (req, res) => {
  const application = await BreederApplication.findOne({ user: req.user._id }).sort({ createdAt: -1 });
  return apiResponse(res, 200, "Application status fetched.", { application });
});

// POST /api/v1/users/breeders/:breederId/follow
const followBreeder = asyncHandler(async (req, res) => {
  if (req.user.role === "breeder" || req.user.role === "super_admin") {
    throw ApiError.forbidden("Only regular users can follow breeders.");
  }

  const breeder = await Breeder.findById(req.params.breederId);
  if (!breeder) throw ApiError.notFound("Breeder not found.");

  const existing = await Follow.findOne({ follower: req.user._id, breeder: breeder._id });
  if (existing) throw ApiError.conflict("You already follow this breeder.");

  await Follow.create({ follower: req.user._id, breeder: breeder._id });
  breeder.followersCount += 1;
  await breeder.save();

  const notificationService = require("../services/notification.service");
  await notificationService.notify({
    recipient: breeder.user,
    sender: req.user._id,
    type: "follow",
    targetType: "breeder",
    targetId: breeder._id,
    message: `${req.user.username} started following you.`,
    io: req.app.get("io"),
  });

  return apiResponse(res, 200, "Breeder followed.");
});

// DELETE /api/v1/users/breeders/:breederId/follow
const unfollowBreeder = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findById(req.params.breederId);
  if (!breeder) throw ApiError.notFound("Breeder not found.");

  const deleted = await Follow.findOneAndDelete({ follower: req.user._id, breeder: breeder._id });
  if (!deleted) throw ApiError.badRequest("You do not follow this breeder.");

  breeder.followersCount = Math.max(0, breeder.followersCount - 1);
  await breeder.save();

  return apiResponse(res, 200, "Breeder unfollowed.");
});

// GET /api/v1/users/me/following
const getMyFollowedBreeders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const [follows, total] = await Promise.all([
    Follow.find({ follower: req.user._id })
      .populate("breeder")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Follow.countDocuments({ follower: req.user._id }),
  ]);

  return apiResponse(
    res,
    200,
    "Followed breeders fetched.",
    follows.map((f) => f.breeder),
    buildPaginationMeta({ page, limit, total })
  );
});

module.exports = {
  getUserByUsername,
  listUsers,
  updateMyProfile,
  updateMyAvatar,
  applyForBreeder,
  getMyBreederApplication,
  followBreeder,
  unfollowBreeder,
  getMyFollowedBreeders,
};
