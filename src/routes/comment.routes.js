const router = require("express").Router();
const commentController = require("../controllers/comment.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const validateRequest = require("../middleware/validateRequest");
const { createCommentValidator } = require("../validators/post.validators");

router.get("/:commentId/replies", optionalAuth, commentController.listReplies);
router.post(
  "/:commentId/replies",
  requireAuth,
  createCommentValidator,
  validateRequest,
  commentController.replyToComment
);
router.delete("/:commentId", requireAuth, commentController.deleteComment);

module.exports = router;
