const mongoose = require("mongoose");
const { Schema } = mongoose;
const { NOTIFICATION_TYPE } = require("../constants");

const notificationSchema = new Schema(
  {
    recipient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: "User", default: null }, // null for system/global notifications
    type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },

    targetType: { type: String, enum: ["post", "short", "comment", "user", "breeder", null], default: null },
    targetId: { type: Schema.Types.ObjectId, default: null },

    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

module.exports = mongoose.model("Notification", notificationSchema);
