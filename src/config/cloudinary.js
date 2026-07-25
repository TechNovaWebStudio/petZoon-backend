const { v2: cloudinary } = require("cloudinary");
const env = require("./env");

// Only configure if credentials are present (prevents silent failures in dev without Cloudinary).
if (env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
} else if (env.isProduction) {
  // eslint-disable-next-line no-console
  console.warn("[cloudinary] Cloudinary credentials missing — media uploads will fail in production.");
}

module.exports = cloudinary;
