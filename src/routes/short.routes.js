const router = require("express").Router();
const shortController = require("../controllers/short.controller");
const commentController = require("../controllers/comment.controller");
const reportController = require("../controllers/report.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { videoUpload } = require("../middleware/upload");
const { uploadLimiter } = require("../middleware/rateLimiter");
const validateRequest = require("../middleware/validateRequest");
const { createCommentValidator } = require("../validators/post.validators");
const { createReportValidator } = require("../validators/report.validators");
const { ROLES } = require("../constants");

// Guest-accessible
router.get("/feed", optionalAuth, shortController.getShortsFeed);
router.get("/:id", optionalAuth, shortController.getShortById);

// Breeder-only
router.post("/", requireAuth, restrictTo(ROLES.BREEDER), uploadLimiter, videoUpload.single("video"), shortController.createShort);
router.delete("/:id", requireAuth, restrictTo(ROLES.BREEDER, ROLES.SUPER_ADMIN), shortController.deleteShort);

// Engagement — requires login
router.post("/:id/like", requireAuth, shortController.likeShort);
router.delete("/:id/like", requireAuth, shortController.unlikeShort);
router.post(
  "/:targetId/report",
  requireAuth,
  createReportValidator,
  validateRequest,
  (req, res, next) => {
    req.params.targetType = "short";
    next();
  },
  reportController.createReport
);

// Comments (nested under shorts)
router.get("/:targetId/comments", optionalAuth, (req, res, next) => {
  req.params.targetType = "short";
  next();
}, commentController.listComments);
router.post(
  "/:targetId/comments",
  requireAuth,
  createCommentValidator,
  validateRequest,
  (req, res, next) => {
    req.params.targetType = "short";
    next();
  },
  commentController.createComment
);

module.exports = router;
