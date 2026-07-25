const mongoose = require("mongoose");
const { Schema } = mongoose;

const shareSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["post", "short"], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true, refPath: "targetType" },
    platform: { type: String, default: "link" }, // e.g. whatsapp, facebook, link-copy
  },
  { timestamps: true }
);

shareSchema.index({ targetType: 1, targetId: 1 });

module.exports = mongoose.model("Share", shareSchema);
