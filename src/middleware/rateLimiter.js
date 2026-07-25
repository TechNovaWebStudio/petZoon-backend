const rateLimit = require("express-rate-limit");
const env = require("../config/env");

// --------------------------------------------------------------------------
// Global limiter — applied to all /api/ routes
// --------------------------------------------------------------------------
const globalLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: "draft-7", // RateLimit headers per IETF draft
  legacyHeaders: false,
  statusCode: 429,
  keyGenerator: (req) => req.ip, // use IP resolved via trust-proxy setting
  message: { success: false, message: "Too many requests. Please try again later." },
  skip: (req) => req.method === "OPTIONS", // never block CORS preflight
});

// --------------------------------------------------------------------------
// Auth limiter — tighter, to slow brute force / credential stuffing
// --------------------------------------------------------------------------
const authLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.authMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  statusCode: 429,
  keyGenerator: (req) => req.ip,
  message: { success: false, message: "Too many auth attempts. Please try again later." },
  skipSuccessfulRequests: false, // count even successful logins
});

// --------------------------------------------------------------------------
// Upload limiter — file-upload routes are heavier; limit more aggressively
// --------------------------------------------------------------------------
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute window
  max: 10,             // max 10 uploads per minute per IP
  standardHeaders: "draft-7",
  legacyHeaders: false,
  statusCode: 429,
  keyGenerator: (req) => req.ip,
  message: { success: false, message: "Too many upload requests. Please slow down." },
});

module.exports = { globalLimiter, authLimiter, uploadLimiter };
