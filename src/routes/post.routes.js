const router = require("express").Router();
const postController = require("../controllers/post.controller");
const commentController = require("../controllers/comment.controller");
const reportController = require("../controllers/report.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { postMediaUpload } = require("../middleware/upload");
const { uploadLimiter } = require("../middleware/rateLimiter");
const validateRequest = require("../middleware/validateRequest");
const { createPostValidator, createCommentValidator } = require("../validators/post.validators");
const { createReportValidator } = require("../validators/report.validators");
const { ROLES } = require("../constants");

// Guest-accessible
router.get("/feed", optionalAuth, postController.getFeed);
router.get("/mine", requireAuth, restrictTo(ROLES.BREEDER), postController.getMyPosts);
router.get("/:id", optionalAuth, postController.getPostById);

// Breeder-only content management
router.post(
  "/",
  requireAuth,
  restrictTo(ROLES.BREEDER),
  uploadLimiter,
  postMediaUpload.array("media", 10),
  createPostValidator,
  validateRequest,
  postController.createPost
);
router.patch("/:id", requireAuth, restrictTo(ROLES.BREEDER), postController.updatePost);
router.delete("/:id", requireAuth, restrictTo(ROLES.BREEDER, ROLES.SUPER_ADMIN), postController.deletePost);

// Engagement — requires login
router.post("/:id/like", requireAuth, postController.likePost);
router.delete("/:id/like", requireAuth, postController.unlikePost);
router.post("/:id/share", requireAuth, postController.sharePost);
router.post(
  "/:targetId/report",
  requireAuth,
  createReportValidator,
  validateRequest,
  (req, res, next) => {
    req.params.targetType = "post";
    next();
  },
  reportController.createReport
);

// Comments (nested under posts)
router.get("/:targetId/comments", optionalAuth, (req, res, next) => {
  req.params.targetType = "post";
  next();
}, commentController.listComments);
router.post(
  "/:targetId/comments",
  requireAuth,
  createCommentValidator,
  validateRequest,
  (req, res, next) => {
    req.params.targetType = "post";
    next();
  },
  commentController.createComment
);

module.exports = router;
