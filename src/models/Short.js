const mongoose = require("mongoose");
const { Schema } = mongoose;
const { POST_STATUS } = require("../constants");

const shortSchema = new Schema(
  {
    video: {
      url: { type: String, required: true },
      publicId: { type: String, required: true },
    },
    thumbnail: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    caption: { type: String, default: "", maxlength: 500 },

    category: { type: Schema.Types.ObjectId, ref: "Category", default: null },
    tags: [{ type: String, lowercase: true, trim: true }],

    viewsCount: { type: Number, default: 0 },
    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    sharesCount: { type: Number, default: 0 },
    reportsCount: { type: Number, default: 0 },

    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },

    status: {
      type: String,
      enum: Object.values(POST_STATUS),
      default: POST_STATUS.PUBLISHED,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

shortSchema.index({ caption: "text", tags: "text" });
shortSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Short", shortSchema);
