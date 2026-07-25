const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const {
  User,
  BreederApplication,
  Breeder,
  Post,
  Short,
  Report,
  Notification,
  Advertisement,
  Banner,
  ActivityLog,
  RefreshToken,
} = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");
const mediaService = require("../services/media.service");
const notificationService = require("../services/notification.service");
const tokenService = require("../services/token.service");
const { ACCOUNT_STATUS, BREEDER_APPLICATION_STATUS, ROLES, POST_STATUS, REPORT_STATUS } = require("../constants");

async function logActivity(req, action, meta = {}) {
  await ActivityLog.create({
    actor: req.user._id,
    action,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
    metadata: meta,
  });
}

/* --------------------------- Dashboard --------------------------- */

// GET /api/v1/admin/dashboard
const getDashboardOverview = asyncHandler(async (req, res) => {
  const [
    totalUsers,
    totalBreeders,
    pendingApplications,
    totalPosts,
    totalShorts,
    pendingReports,
  ] = await Promise.all([
    User.countDocuments({ isDeleted: false }),
    Breeder.countDocuments({}),
    BreederApplication.countDocuments({ status: BREEDER_APPLICATION_STATUS.PENDING }),
    Post.countDocuments({ isDeleted: false }),
    Short.countDocuments({ isDeleted: false }),
    Report.countDocuments({ status: REPORT_STATUS.PENDING }),
  ]);

  return apiResponse(res, 200, "Dashboard overview fetched.", {
    totalUsers,
    totalBreeders,
    pendingApplications,
    totalPosts,
    totalShorts,
    pendingReports,
  });
});

/* --------------------------- User Management --------------------------- */

// GET /api/v1/admin/users
const listAllUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.status) filter.accountStatus = req.query.status;
  if (req.query.includeDeleted !== "true") filter.isDeleted = false;

  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Users fetched.", users.map((u) => u.toPublicJSON()), buildPaginationMeta({ page, limit, total }));
});

async function setAccountStatus(req, res, status, action) {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound("User not found.");
  if (user.role === ROLES.SUPER_ADMIN) throw ApiError.forbidden("Cannot modify a Super Admin account.");

  user.accountStatus = status;
  await user.save();
  if (status !== ACCOUNT_STATUS.ACTIVE) await tokenService.revokeAllUserSessions(user._id);

  await logActivity(req, action, { targetUser: user._id.toString() });
  return apiResponse(res, 200, `User ${status}.`, { user: user.toPublicJSON() });
}

// PATCH /api/v1/admin/users/:id/suspend
const suspendUser = asyncHandler((req, res) => setAccountStatus(req, res, ACCOUNT_STATUS.SUSPENDED, "USER_SUSPENDED"));
// PATCH /api/v1/admin/users/:id/ban
const banUser = asyncHandler((req, res) => setAccountStatus(req, res, ACCOUNT_STATUS.BANNED, "USER_BANNED"));
// PATCH /api/v1/admin/users/:id/reactivate
const reactivateUser = asyncHandler((req, res) => setAccountStatus(req, res, ACCOUNT_STATUS.ACTIVE, "USER_REACTIVATED"));

// DELETE /api/v1/admin/users/:id (soft delete)
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound("User not found.");
  if (user.role === ROLES.SUPER_ADMIN) throw ApiError.forbidden("Cannot delete a Super Admin account.");

  user.isDeleted = true;
  user.deletedAt = new Date();
  user.accountStatus = ACCOUNT_STATUS.DELETED;
  await user.save();
  await tokenService.revokeAllUserSessions(user._id);
  await logActivity(req, "USER_DELETED", { targetUser: user._id.toString() });

  return apiResponse(res, 200, "User deleted.");
});

// PATCH /api/v1/admin/users/:id/restore
const restoreUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound("User not found.");

  user.isDeleted = false;
  user.deletedAt = null;
  user.accountStatus = ACCOUNT_STATUS.ACTIVE;
  await user.save();
  await logActivity(req, "USER_RESTORED", { targetUser: user._id.toString() });

  return apiResponse(res, 200, "User restored.", { user: user.toPublicJSON() });
});

/* --------------------------- Breeder Management --------------------------- */

// GET /api/v1/admin/breeder-applications
const listBreederApplications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const [applications, total] = await Promise.all([
    BreederApplication.find(filter).populate("user", "username fullName email").sort({ createdAt: -1 }).skip(skip).limit(limit),
    BreederApplication.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Applications fetched.", applications, buildPaginationMeta({ page, limit, total }));
});

// PATCH /api/v1/admin/breeder-applications/:id/approve
const approveBreederApplication = asyncHandler(async (req, res) => {
  const application = await BreederApplication.findById(req.params.id).populate("user");
  if (!application) throw ApiError.notFound("Application not found.");
  if (application.status !== BREEDER_APPLICATION_STATUS.PENDING) {
    throw ApiError.badRequest("Only pending applications can be approved.");
  }

  application.status = BREEDER_APPLICATION_STATUS.APPROVED;
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  await application.save();

  const breeder = await Breeder.create({
    user: application.user._id,
    application: application._id,
    businessName: application.businessName,
    profileImage: application.profileImage,
    bannerImage: application.bannerImage,
    description: application.description,
    specialization: application.specialization,
    contact: { phone: application.phone, whatsapp: application.whatsapp },
    location: {
      address: application.address,
      country: application.country,
      state: application.state,
      district: application.district,
      googleMap: application.googleMap,
    },
    social: {
      website: application.website,
      facebook: application.facebook,
      instagram: application.instagram,
      youtube: application.youtube,
    },
  });

  await User.findByIdAndUpdate(application.user._id, { role: ROLES.BREEDER, breederProfile: breeder._id });

  await notificationService.notify({
    recipient: application.user._id,
    type: "breeder_approved",
    message: "Congratulations! Your breeder application has been approved.",
    io: req.app.get("io"),
  });
  await logActivity(req, "BREEDER_APPROVED", { applicationId: application._id.toString() });

  return apiResponse(res, 200, "Breeder application approved.", { breeder });
});

// PATCH /api/v1/admin/breeder-applications/:id/reject
const rejectBreederApplication = asyncHandler(async (req, res) => {
  const application = await BreederApplication.findById(req.params.id);
  if (!application) throw ApiError.notFound("Application not found.");
  if (application.status !== BREEDER_APPLICATION_STATUS.PENDING) {
    throw ApiError.badRequest("Only pending applications can be rejected.");
  }

  application.status = BREEDER_APPLICATION_STATUS.REJECTED;
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  application.rejectionReason = req.body.reason;
  await application.save();

  await notificationService.notify({
    recipient: application.user,
    type: "breeder_rejected",
    message: `Your breeder application was rejected. Reason: ${req.body.reason}`,
    io: req.app.get("io"),
  });
  await logActivity(req, "BREEDER_REJECTED", { applicationId: application._id.toString() });

  return apiResponse(res, 200, "Breeder application rejected.", { application });
});

// PATCH /api/v1/admin/breeders/:id/verify
const verifyBreeder = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findById(req.params.id);
  if (!breeder) throw ApiError.notFound("Breeder not found.");
  breeder.isVerified = true;
  breeder.verifiedAt = new Date();
  await breeder.save();
  await logActivity(req, "BREEDER_VERIFIED", { breederId: breeder._id.toString() });
  return apiResponse(res, 200, "Breeder verified.", { breeder });
});

// PATCH /api/v1/admin/breeders/:id/unverify
const unverifyBreeder = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findById(req.params.id);
  if (!breeder) throw ApiError.notFound("Breeder not found.");
  breeder.isVerified = false;
  breeder.verifiedAt = null;
  await breeder.save();
  await logActivity(req, "BREEDER_UNVERIFIED", { breederId: breeder._id.toString() });
  return apiResponse(res, 200, "Verification badge removed.", { breeder });
});

// PATCH /api/v1/admin/breeders/:id/suspend
const suspendBreeder = asyncHandler(async (req, res) => {
  const breeder = await Breeder.findById(req.params.id);
  if (!breeder) throw ApiError.notFound("Breeder not found.");
  breeder.isSuspended = true;
  await breeder.save();
  await logActivity(req, "BREEDER_SUSPENDED", { breederId: breeder._id.toString() });
  return apiResponse(res, 200, "Breeder suspended.", { breeder });
});

/* --------------------------- Post / Shorts Management --------------------------- */

async function moderateContent(Model, id, status) {
  const doc = await Model.findById(id);
  if (!doc) throw ApiError.notFound("Content not found.");
  doc.status = status;
  if (status === POST_STATUS.DELETED) {
    doc.isDeleted = true;
    doc.deletedAt = new Date();
  } else if (status === POST_STATUS.PUBLISHED) {
    doc.isDeleted = false;
    doc.deletedAt = null;
  }
  await doc.save();
  return doc;
}

// DELETE /api/v1/admin/posts/:id
const adminDeletePost = asyncHandler(async (req, res) => {
  const post = await moderateContent(Post, req.params.id, POST_STATUS.DELETED);
  await logActivity(req, "POST_DELETED_BY_ADMIN", { postId: post._id.toString() });
  return apiResponse(res, 200, "Post deleted.", { post });
});

// PATCH /api/v1/admin/posts/:id/hide
const adminHidePost = asyncHandler(async (req, res) => {
  const post = await moderateContent(Post, req.params.id, POST_STATUS.HIDDEN);
  await logActivity(req, "POST_HIDDEN", { postId: post._id.toString() });
  return apiResponse(res, 200, "Post hidden.", { post });
});

// PATCH /api/v1/admin/posts/:id/restore
const adminRestorePost = asyncHandler(async (req, res) => {
  const post = await moderateContent(Post, req.params.id, POST_STATUS.PUBLISHED);
  await logActivity(req, "POST_RESTORED", { postId: post._id.toString() });
  return apiResponse(res, 200, "Post restored.", { post });
});

// PATCH /api/v1/admin/posts/:id/pin
const adminPinPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound("Post not found.");
  post.isPinned = !post.isPinned;
  post.isFeatured = post.isPinned;
  await post.save();
  return apiResponse(res, 200, `Post ${post.isPinned ? "pinned" : "unpinned"}.`, { post });
});

// DELETE /api/v1/admin/shorts/:id
const adminDeleteShort = asyncHandler(async (req, res) => {
  const short = await moderateContent(Short, req.params.id, POST_STATUS.DELETED);
  await logActivity(req, "SHORT_DELETED_BY_ADMIN", { shortId: short._id.toString() });
  return apiResponse(res, 200, "Short deleted.", { short });
});

// PATCH /api/v1/admin/shorts/:id/hide
const adminHideShort = asyncHandler(async (req, res) => {
  const short = await moderateContent(Short, req.params.id, POST_STATUS.HIDDEN);
  return apiResponse(res, 200, "Short hidden.", { short });
});

// PATCH /api/v1/admin/shorts/:id/restore
const adminRestoreShort = asyncHandler(async (req, res) => {
  const short = await moderateContent(Short, req.params.id, POST_STATUS.PUBLISHED);
  return apiResponse(res, 200, "Short restored.", { short });
});

/* --------------------------- Reports Management --------------------------- */

// GET /api/v1/admin/reports
const listReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.targetType) filter.targetType = req.query.targetType;

  const [reports, total] = await Promise.all([
    Report.find(filter).populate("reportedBy", "username fullName").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Report.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Reports fetched.", reports, buildPaginationMeta({ page, limit, total }));
});

// PATCH /api/v1/admin/reports/:id/resolve
const resolveReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw ApiError.notFound("Report not found.");

  report.status = REPORT_STATUS.RESOLVED;
  report.resolvedBy = req.user._id;
  report.resolutionNote = req.body.note || null;
  report.resolvedAt = new Date();
  await report.save();

  await notificationService.notify({
    recipient: report.reportedBy,
    type: "report_status",
    message: "Your report has been reviewed and resolved. Thank you for helping keep Aqua Bits safe.",
    io: req.app.get("io"),
  });

  return apiResponse(res, 200, "Report resolved.", { report });
});

// PATCH /api/v1/admin/reports/:id/dismiss
const dismissReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw ApiError.notFound("Report not found.");
  report.status = REPORT_STATUS.DISMISSED;
  report.resolvedBy = req.user._id;
  report.resolvedAt = new Date();
  await report.save();
  return apiResponse(res, 200, "Report dismissed.", { report });
});

/* --------------------------- Advertisement & Banner Management --------------------------- */

// POST /api/v1/admin/advertisements
const createAdvertisement = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("Ad image is required.");
  const image = await mediaService.uploadBuffer(req.file.buffer, { folder: "ads", resourceType: "image" });

  const ad = await Advertisement.create({
    title: req.body.title,
    image,
    linkUrl: req.body.linkUrl,
    placement: req.body.placement,
    startDate: req.body.startDate,
    endDate: req.body.endDate,
    createdBy: req.user._id,
  });

  return apiResponse(res, 201, "Advertisement created.", { ad });
});

// GET /api/v1/admin/advertisements
const listAdvertisements = asyncHandler(async (req, res) => {
  const ads = await Advertisement.find({}).sort({ createdAt: -1 });
  return apiResponse(res, 200, "Advertisements fetched.", ads);
});

// PATCH /api/v1/admin/advertisements/:id
const updateAdvertisement = asyncHandler(async (req, res) => {
  const ad = await Advertisement.findById(req.params.id);
  if (!ad) throw ApiError.notFound("Advertisement not found.");

  ["title", "linkUrl", "placement", "startDate", "endDate", "isActive"].forEach((field) => {
    if (req.body[field] !== undefined) ad[field] = req.body[field];
  });
  if (req.file) {
    const oldPublicId = ad.image?.publicId;
    ad.image = await mediaService.uploadBuffer(req.file.buffer, { folder: "ads", resourceType: "image" });
    if (oldPublicId) await mediaService.deleteAsset(oldPublicId);
  }
  await ad.save();
  return apiResponse(res, 200, "Advertisement updated.", { ad });
});

// DELETE /api/v1/admin/advertisements/:id
const deleteAdvertisement = asyncHandler(async (req, res) => {
  const ad = await Advertisement.findById(req.params.id);
  if (!ad) throw ApiError.notFound("Advertisement not found.");
  await ad.deleteOne();
  if (ad.image?.publicId) await mediaService.deleteAsset(ad.image.publicId);
  return apiResponse(res, 200, "Advertisement deleted.");
});

// POST /api/v1/admin/banners
const createBanner = asyncHandler(async (req, res) => {
  if (!req.file) throw ApiError.badRequest("Banner image is required.");
  const image = await mediaService.uploadBuffer(req.file.buffer, { folder: "banners", resourceType: "image" });

  const banner = await Banner.create({
    title: req.body.title,
    type: req.body.type,
    image,
    linkUrl: req.body.linkUrl,
    order: req.body.order || 0,
    createdBy: req.user._id,
  });

  return apiResponse(res, 201, "Banner created.", { banner });
});

// GET /api/v1/admin/banners
const listBanners = asyncHandler(async (req, res) => {
  const banners = await Banner.find({}).sort({ order: 1, createdAt: -1 });
  return apiResponse(res, 200, "Banners fetched.", banners);
});

// DELETE /api/v1/admin/banners/:id
const deleteBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.findById(req.params.id);
  if (!banner) throw ApiError.notFound("Banner not found.");
  await banner.deleteOne();
  if (banner.image?.publicId) await mediaService.deleteAsset(banner.image.publicId);
  return apiResponse(res, 200, "Banner deleted.");
});

/* --------------------------- Notifications (broadcast) --------------------------- */

// POST /api/v1/admin/notifications/global
const sendGlobalNotification = asyncHandler(async (req, res) => {
  const { message, role } = req.body; // role: "user" | "breeder" | undefined (=all)
  const filter = { isDeleted: false };
  if (role) filter.role = role;

  const recipients = await User.find(filter).distinct("_id");
  await notificationService.notifyMany(recipients, {
    type: role === "breeder" ? "admin" : "global",
    message,
    io: req.app.get("io"),
  });

  await logActivity(req, "GLOBAL_NOTIFICATION_SENT", { role: role || "all", recipientCount: recipients.length });

  return apiResponse(res, 200, `Notification sent to ${recipients.length} users.`);
});

/* --------------------------- Security / Logs --------------------------- */

// GET /api/v1/admin/activity-logs
const listActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (req.query.action) filter.action = req.query.action;

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).populate("actor", "username fullName role").sort({ createdAt: -1 }).skip(skip).limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Activity logs fetched.", logs, buildPaginationMeta({ page, limit, total }));
});

// GET /api/v1/admin/login-history
const loginHistory = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { action: { $in: ["LOGIN_SUCCESS", "LOGIN_FAILED"] } };

  const [logs, total] = await Promise.all([
    ActivityLog.find(filter).populate("actor", "username fullName").sort({ createdAt: -1 }).skip(skip).limit(limit),
    ActivityLog.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Login history fetched.", logs, buildPaginationMeta({ page, limit, total }));
});

// GET /api/v1/admin/device-sessions/:userId
const listDeviceSessions = asyncHandler(async (req, res) => {
  const sessions = await RefreshToken.find({ user: req.params.userId, isRevoked: false }).select(
    "userAgent ip createdAt expiresAt"
  );
  return apiResponse(res, 200, "Device sessions fetched.", sessions);
});

module.exports = {
  getDashboardOverview,
  listAllUsers,
  suspendUser,
  banUser,
  reactivateUser,
  deleteUser,
  restoreUser,
  listBreederApplications,
  approveBreederApplication,
  rejectBreederApplication,
  verifyBreeder,
  unverifyBreeder,
  suspendBreeder,
  adminDeletePost,
  adminHidePost,
  adminRestorePost,
  adminPinPost,
  adminDeleteShort,
  adminHideShort,
  adminRestoreShort,
  listReports,
  resolveReport,
  dismissReport,
  createAdvertisement,
  listAdvertisements,
  updateAdvertisement,
  deleteAdvertisement,
  createBanner,
  listBanners,
  deleteBanner,
  sendGlobalNotification,
  listActivityLogs,
  loginHistory,
  listDeviceSessions,
};
