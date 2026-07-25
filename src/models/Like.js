const mongoose = require("mongoose");
const { Schema } = mongoose;
const { LIKE_TARGET_TYPE } = require("../constants");

const likeSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: Object.values(LIKE_TARGET_TYPE), required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, refPath: "targetType" },
  },
  { timestamps: true }
);

likeSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });

module.exports = mongoose.model("Like", likeSchema);
