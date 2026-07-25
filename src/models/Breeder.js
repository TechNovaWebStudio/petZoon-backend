const mongoose = require("mongoose");
const { Schema } = mongoose;

const breederSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    application: { type: Schema.Types.ObjectId, ref: "BreederApplication", required: true },

    businessName: { type: String, required: true, trim: true },
    profileImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    bannerImage: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    description: { type: String, maxlength: 2000 },
    specialization: [{ type: String }],

    contact: {
      phone: { type: String, required: true },
      whatsapp: { type: String },
    },
    location: {
      address: { type: String },
      country: { type: String, required: true },
      state: { type: String, required: true },
      district: { type: String, required: true },
      googleMap: { type: String, default: null },
      // For "Nearby" feed geo queries
      coordinates: {
        type: { type: String, enum: ["Point"], default: "Point" },
        coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      },
    },
    social: {
      website: { type: String, default: null },
      facebook: { type: String, default: null },
      instagram: { type: String, default: null },
      youtube: { type: String, default: null },
    },

    isVerified: { type: Boolean, default: false },
    verifiedAt: { type: Date, default: null },

    followersCount: { type: Number, default: 0 },
    postsCount: { type: Number, default: 0 },
    shortsCount: { type: Number, default: 0 },

    isSuspended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

breederSchema.index({ businessName: "text", description: "text", specialization: "text" });
breederSchema.index({ "location.coordinates": "2dsphere" });

module.exports = mongoose.model("Breeder", breederSchema);
