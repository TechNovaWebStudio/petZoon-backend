const multer = require("multer");
const ApiError = require("../utils/ApiError");

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const DOC_TYPES = [...IMAGE_TYPES, "application/pdf"];

function buildUploader({ allowedMimeTypes, maxSizeMb }) {
  return multer({
    storage: multer.memoryStorage(), // files are streamed straight to Cloudinary, never written to disk
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (!allowedMimeTypes.includes(file.mimetype)) {
        return cb(ApiError.badRequest(`Unsupported file type: ${file.mimetype}`));
      }
      cb(null, true);
    },
  });
}

const imageUpload = buildUploader({ allowedMimeTypes: IMAGE_TYPES, maxSizeMb: 10 });
const videoUpload = buildUploader({ allowedMimeTypes: VIDEO_TYPES, maxSizeMb: 200 });
const docUpload = buildUploader({ allowedMimeTypes: DOC_TYPES, maxSizeMb: 10 });

// Mixed upload for Posts: multiple images + multiple videos in one request.
const postMediaUpload = buildUploader({
  allowedMimeTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
  maxSizeMb: 200,
});

module.exports = { imageUpload, videoUpload, docUpload, postMediaUpload };
