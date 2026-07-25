const mongoose = require("mongoose");
const { Schema } = mongoose;

/**
 * Singleton document — always accessed via Settings.getSingleton().
 * Holds global site configuration editable only by the Super Admin.
 */
const settingsSchema = new Schema(
  {
    siteName: { type: String, default: "Aqua Bits" },
    logo: {
      url: { type: String, default: null },
      publicId: { type: String, default: null },
    },
    theme: { type: String, default: "default" },
    contact: {
      email: { type: String, default: null },
      phone: { type: String, default: null },
    },
    social: {
      facebook: { type: String, default: null },
      instagram: { type: String, default: null },
      youtube: { type: String, default: null },
      twitter: { type: String, default: null },
    },
    privacyPolicy: { type: String, default: "" },
    termsAndConditions: { type: String, default: "" },
    aboutUs: { type: String, default: "" },
    appVersion: { type: String, default: "1.0.0" },
  },
  { timestamps: true }
);

settingsSchema.statics.getSingleton = async function getSingleton() {
  let settings = await this.findOne();
  if (!settings) settings = await this.create({});
  return settings;
};

module.exports = mongoose.model("Settings", settingsSchema);
