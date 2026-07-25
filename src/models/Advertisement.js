const mongoose = require("mongoose");
const { Schema } = mongoose;

const advertisementSchema = new Schema(
  {
    title: { type: String, required: true },
    image: {
      url: { type: String, required: true },
      publicId: { type: String, required: true },
    },
    linkUrl: { type: String, default: null },
    placement: { type: String, enum: ["home_banner", "explore_banner", "feed_inline"], default: "home_banner" },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Advertisement", advertisementSchema);
