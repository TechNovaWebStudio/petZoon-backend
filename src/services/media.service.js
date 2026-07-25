const cloudinary = require("../config/cloudinary");
const ApiError = require("../utils/ApiError");

/**
 * Uploads an in-memory buffer (from multer memoryStorage) to Cloudinary.
 * resourceType: "image" | "video" | "auto"
 */
function uploadBuffer(buffer, { folder, resourceType = "auto" }) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `aquabits/${folder}`, resource_type: resourceType },
      (error, result) => {
        if (error) return reject(ApiError.internal(`Cloudinary upload failed: ${error.message}`));
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

async function uploadMany(files, { folder, resourceType }) {
  return Promise.all(files.map((file) => uploadBuffer(file.buffer, { folder, resourceType })));
}

async function deleteAsset(publicId, resourceType = "image") {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    // Non-fatal: log-and-continue pattern is handled by caller's logger if needed.
  }
}

module.exports = { uploadBuffer, uploadMany, deleteAsset };
