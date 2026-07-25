const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * Single collection for both top-level comments and replies.
 * targetType/targetId point at the Post or Short being commented on.
 * parentComment is null for a top-level comment, or the comment being replied to.
 */
const commentSchema = new Schema(
  {
    targetType: { type: String, enum: ["post", "short"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, refPath: "targetType", index: true },

    parentComment: { type: Schema.Types.ObjectId, ref: "Comment", default: null, index: true },

    text: { type: String, required: true, trim: true, maxlength: 1000 },

    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },

    likesCount: { type: Number, default: 0 },
    repliesCount: { type: Number, default: 0 },
    reportsCount: { type: Number, default: 0 },

    isEdited: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

commentSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

module.exports = mongoose.model("Comment", commentSchema);
