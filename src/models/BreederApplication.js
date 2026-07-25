const mongoose = require("mongoose");
const { Schema } = mongoose;
const { BREEDER_APPLICATION_STATUS } = require("../constants");

const breederApplicationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },

    businessName: { type: String, required: true, trim: true },
    experience: { type: String, required: true },
    specialization: [{ type: String }],
    phone: { type: String, required: true },
    whatsapp: { type: String },
    address: { type: String, required: true },
    country: { type: String, required: true },
    state: { type: String, required: true },
    district: { type: String, required: true },

    website: { type: String, default: null },
    facebook: { type: String, default: null },
    instagram: { type: String, default: null },
    youtube: { type: String, default: null },
    googleMap: { type: String, default: null },

    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    bannerImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    governmentId: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },

    description: { type: String, required: true, maxlength: 2000 },

    status: {
      type: String,
      enum: Object.values(BREEDER_APPLICATION_STATUS),
      default: BREEDER_APPLICATION_STATUS.PENDING,
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("BreederApplication", breederApplicationSchema);
