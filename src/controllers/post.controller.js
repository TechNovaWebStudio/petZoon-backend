const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Post, Like, Share, Follow, Breeder, Category } = require("../models");
const { getPagination, buildPaginationMeta } = require("../utils/pagination");
const mediaService = require("../services/media.service");
const notificationService = require("../services/notification.service");
const { POST_STATUS, LIKE_TARGET_TYPE } = require("../constants");

const baseVisibleFilter = { status: POST_STATUS.PUBLISHED, isDeleted: false };

// GET /api/v1/posts/feed?type=latest|trending|popular|nearby|following|recommended
const getFeed = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const type = req.query.type || "latest";
  let filter = { ...baseVisibleFilter };
  let sort = { createdAt: -1 };

  if (type === "trending" || type === "popular") {
    sort = { likesCount: -1, viewsCount: -1, createdAt: -1 };
  } else if (type === "following") {
    if (!req.user) throw ApiError.unauthorized("Please login first.");
    const followedBreederIds = await Follow.find({ follower: req.user._id }).distinct("breeder");
    const breederUserIds = await Breeder.find({ _id: { $in: followedBreederIds } }).distinct("user");
    filter.createdBy = { $in: breederUserIds };
  } else if (type === "nearby") {
    if (req.user?.district) filter["location.district"] = req.user.district;
  } else if (type === "recommended") {
    // Simple heuristic: featured + high engagement. A real recommender would
    // use user interaction history; kept intentionally simple here.
    filter.isFeatured = true;
    sort = { likesCount: -1, createdAt: -1 };
  }

  const [posts, total] = await Promise.all([
    Post.find(filter)
      .populate("createdBy", "username fullName avatar role")
      .populate("category", "name slug")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Post.countDocuments(filter),
  ]);

  return apiResponse(res, 200, "Feed fetched.", posts, buildPaginationMeta({ page, limit, total }));
});

// GET /api/v1/posts/:id (guest-accessible)
const getPostById = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, ...baseVisibleFilter })
    .populate("createdBy", "username fullName avatar role")
    .populate("category", "name slug");
  if (!post) throw ApiError.notFound("Post not found.");

  post.viewsCount += 1;
  await post.save();

  let isLiked = false;
  if (req.user) {
    isLiked = !!(await Like.exists({ user: req.user._id, targetType: LIKE_TARGET_TYPE.POST, targetId: post._id }));
  }

  return apiResponse(res, 200, "Post fetched.", { post, isLiked });
});

// POST /api/v1/posts (breeder only)
const createPost = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.body.category);
  if (!category || !category.isActive) throw ApiError.badRequest("Invalid category.");

  const files = req.files || [];
  const imageFiles = files.filter((f) => f.mimetype.startsWith("image/"));
  const videoFiles = files.filter((f) => f.mimetype.startsWith("video/"));

  const [images, videos] = await Promise.all([
    mediaService.uploadMany(imageFiles, { folder: "posts/images", resourceType: "image" }),
    mediaService.uploadMany(videoFiles, { folder: "posts/videos", resourceType: "video" }),
  ]);

  const post = await Post.create({
    title: req.body.title,
    description: req.body.description,
    images,
    videos: videos.map((v) => ({ ...v, thumbnail: null })),
    category: category._id,
    subCategory: req.body.subCategory || null,
    petCategory: req.body.petCategory,
    breed: req.body.breed,
    location: {
      country: req.body.country,
      state: req.body.state,
      district: req.body.district,
    },
    tags: req.body.tags ? String(req.body.tags).split(",").map((t) => t.trim().toLowerCase()) : [],
    createdBy: req.user._id,
  });

  await Breeder.updateOne({ user: req.user._id }, { $inc: { postsCount: 1 } });

  return apiResponse(res, 201, "Post created.", { post });
});

// PATCH /api/v1/posts/:id (owner breeder only)
const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.isDeleted) throw ApiError.notFound("Post not found.");
  if (!post.createdBy.equals(req.user._id)) throw ApiError.forbidden("You can only edit your own posts.");

  const editableFields = ["title", "description", "petCategory", "breed"];
  for (const field of editableFields) {
    if (req.body[field] !== undefined) post[field] = req.body[field];
  }
  if (req.body.tags) post.tags = String(req.body.tags).split(",").map((t) => t.trim().toLowerCase());

  await post.save();
  return apiResponse(res, 200, "Post updated.", { post });
});

// DELETE /api/v1/posts/:id (owner breeder, soft delete)
const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.isDeleted) throw ApiError.notFound("Post not found.");
  if (!post.createdBy.equals(req.user._id) && req.user.role !== "super_admin") {
    throw ApiError.forbidden("You can only delete your own posts.");
  }

  post.isDeleted = true;
  post.deletedAt = new Date();
  post.status = POST_STATUS.DELETED;
  await post.save();

  await Breeder.updateOne({ user: post.createdBy }, { $inc: { postsCount: -1 } });

  return apiResponse(res, 200, "Post deleted.");
});

// GET /api/v1/posts/mine (breeder only)
const getMyPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { createdBy: req.user._id, isDeleted: false };
  const [posts, total] = await Promise.all([
    Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments(filter),
  ]);
  return apiResponse(res, 200, "Your posts fetched.", posts, buildPaginationMeta({ page, limit, total }));
});

// POST /api/v1/posts/:id/like (requires login)
const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, ...baseVisibleFilter });
  if (!post) throw ApiError.notFound("Post not found.");

  const existing = await Like.findOne({ user: req.user._id, targetType: LIKE_TARGET_TYPE.POST, targetId: post._id });
  if (existing) throw ApiError.conflict("You already liked this post.");

  await Like.create({ user: req.user._id, targetType: LIKE_TARGET_TYPE.POST, targetId: post._id });
  post.likesCount += 1;
  await post.save();

  await notificationService.notify({
    recipient: post.createdBy,
    sender: req.user._id,
    type: "like",
    targetType: "post",
    targetId: post._id,
    message: `${req.user.username} liked your post.`,
    io: req.app.get("io"),
  });

  return apiResponse(res, 200, "Post liked.", { likesCount: post.likesCount });
});

// DELETE /api/v1/posts/:id/like (requires login)
const unlikePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound("Post not found.");

  const deleted = await Like.findOneAndDelete({
    user: req.user._id,
    targetType: LIKE_TARGET_TYPE.POST,
    targetId: post._id,
  });
  if (!deleted) throw ApiError.badRequest("You have not liked this post.");

  post.likesCount = Math.max(0, post.likesCount - 1);
  await post.save();

  return apiResponse(res, 200, "Post unliked.", { likesCount: post.likesCount });
});

// POST /api/v1/posts/:id/share (requires login)
const sharePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ _id: req.params.id, ...baseVisibleFilter });
  if (!post) throw ApiError.notFound("Post not found.");

  await Share.create({ user: req.user._id, targetType: "post", targetId: post._id, platform: req.body.platform || "link" });
  post.sharesCount += 1;
  await post.save();

  return apiResponse(res, 200, "Post shared.", { sharesCount: post.sharesCount });
});

module.exports = {
  getFeed,
  getPostById,
  createPost,
  updatePost,
  deletePost,
  getMyPosts,
  likePost,
  unlikePost,
  sharePost,
};
