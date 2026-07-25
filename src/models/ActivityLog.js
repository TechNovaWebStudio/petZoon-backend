const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * Generic audit trail entry. Written for security-sensitive events
 * (login, failed login, role changes, admin actions, content moderation).
 */
const activityLogSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: "User", default: null },
    action: { type: String, required: true }, // e.g. "LOGIN_SUCCESS", "USER_BANNED", "CATEGORY_DELETED"
    targetType: { type: String, default: null },
    targetId: { type: Schema.Types.ObjectId, default: null },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

activityLogSchema.index({ createdAt: -1 });
activityLogSchema.index({ actor: 1, createdAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
