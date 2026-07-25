const mongoose = require("mongoose");
const { Schema } = mongoose;
const { POST_STATUS } = require("../constants");

const postSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, default: "", maxlength: 3000 },

    images: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
      },
    ],
    videos: [
      {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
        thumbnail: { type: String, default: null },
      },
    ],

    category: { type: Schema.Types.ObjectId, ref: "Category", required: true, index: true },
    subCategory: { type: Schema.Types.ObjectId, ref: "SubCategory", default: null },
    petCategory: { type: String, default: null },
    breed: { type: String, default: null },

    location: {
      country: { type: String },
      state: { type: String },
      district: { type: String },
      coordinates: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], default: [0, 0] },
      },
    },

    tags: [{ type: String, lowercase: true, trim: true }],

    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    sharesCount: { type: Number, default: 0 },
    viewsCount: { type: Number, default: 0 },
    reportsCount: { type: Number, default: 0 },

    isPinned: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },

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

postSchema.index({ title: "text", description: "text", tags: "text", breed: "text" });
postSchema.index({ "location.coordinates": "2dsphere" });
postSchema.index({ createdAt: -1 });
postSchema.index({ likesCount: -1 });
postSchema.index({ viewsCount: -1 });

module.exports = mongoose.model("Post", postSchema);
