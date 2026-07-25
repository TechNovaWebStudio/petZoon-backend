const mongoose = require("mongoose");
const { Schema } = mongoose;

const bannerSchema = new Schema(
  {
    title: { type: String, required: true },
    type: { type: String, enum: ["homepage", "promotion", "event"], required: true },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, required: true },
    },
    linkUrl: { type: String, default: null },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Banner", bannerSchema);
