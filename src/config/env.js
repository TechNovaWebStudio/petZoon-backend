const dotenv = require("dotenv");
dotenv.config();

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";

// Fields that are CRITICAL — missing them in production is a hard crash.
const CRITICAL = ["MONGO_URI", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];
// Fields that are strongly recommended but not fatal in dev.
const RECOMMENDED = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];

for (const key of CRITICAL) {
  if (!process.env[key]) {
    if (isProduction) {
      // eslint-disable-next-line no-console
      console.error(`[env] FATAL: ${key} is not set. Cannot start in production without it.`);
      process.exit(1);
    } else {
      // eslint-disable-next-line no-console
      console.warn(`[env] WARNING: ${key} is not set. Set it in .env before deploying to production.`);
    }
  }
}

for (const key of RECOMMENDED) {
  if (!process.env[key]) {
    // eslint-disable-next-line no-console
    console.warn(`[env] INFO: ${key} is not configured. Media uploads will not work.`);
  }
}

// Support multiple CORS origins via a comma-separated CLIENT_URLS env var.
// Falls back to CLIENT_URL (single) or localhost for development.
function parseAllowedOrigins() {
  if (process.env.CLIENT_URLS) {
    return process.env.CLIENT_URLS.split(",").map((u) => u.trim()).filter(Boolean);
  }
  return [process.env.CLIENT_URL || "http://localhost:3000"];
}

module.exports = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  allowedOrigins: parseAllowedOrigins(),

  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/aquabits",

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || (isProduction ? undefined : "dev_access_secret_change_me"),
    refreshSecret: process.env.JWT_REFRESH_SECRET || (isProduction ? undefined : "dev_refresh_secret_change_me"),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
    cookieRefreshName: process.env.COOKIE_REFRESH_NAME || "aquabits_rt",
  },

  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,

  superAdmin: {
    fullName: process.env.SUPER_ADMIN_FULL_NAME,
    username: process.env.SUPER_ADMIN_USERNAME,
    email: process.env.SUPER_ADMIN_EMAIL,
    phone: process.env.SUPER_ADMIN_PHONE,
    password: process.env.SUPER_ADMIN_PASSWORD,
  },

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    max: Number(process.env.RATE_LIMIT_MAX) || 300,
    authMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  },

  logLevel: process.env.LOG_LEVEL || "info",
};
