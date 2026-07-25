const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const { Settings } = require("../models");
const mediaService = require("../services/media.service");

// GET /api/v1/settings (guest-accessible)
const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.getSingleton();
  return apiResponse(res, 200, "Settings fetched.", { settings });
});

// PATCH /api/v1/admin/settings (super_admin only)
const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.getSingleton();

  const editableFields = [
    "siteName",
    "theme",
    "privacyPolicy",
    "termsAndConditions",
    "aboutUs",
    "appVersion",
  ];
  editableFields.forEach((field) => {
    if (req.body[field] !== undefined) settings[field] = req.body[field];
  });

  ["email", "phone"].forEach((field) => {
    if (req.body[`contact_${field}`] !== undefined) settings.contact[field] = req.body[`contact_${field}`];
  });
  ["facebook", "instagram", "youtube", "twitter"].forEach((field) => {
    if (req.body[`social_${field}`] !== undefined) settings.social[field] = req.body[`social_${field}`];
  });

  if (req.file) {
    const oldPublicId = settings.logo?.publicId;
    settings.logo = await mediaService.uploadBuffer(req.file.buffer, { folder: "settings/logo", resourceType: "image" });
    if (oldPublicId) await mediaService.deleteAsset(oldPublicId);
  }

  await settings.save();
  return apiResponse(res, 200, "Settings updated.", { settings });
});

module.exports = { getSettings, updateSettings };
