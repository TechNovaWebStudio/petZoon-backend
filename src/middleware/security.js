const helmet = require("helmet");
const cors = require("cors");
const mongoSanitize = require("express-mongo-sanitize");
const xss = require("xss-clean");
const env = require("../config/env");

// ---------------------------------------------------------------------------
// Helmet — security headers
// ---------------------------------------------------------------------------
const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  // Prevent MIME-type sniffing
  noSniff: true,
  // Clickjacking protection
  frameguard: { action: "deny" },
  // HSTS — only in production; also set preload so browsers keep it cached
  hsts: env.isProduction
    ? { maxAge: 31536000, includeSubDomains: true, preload: true }
    : false,
  // Prevent referrer leaking sensitive URL segments
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
});

// ---------------------------------------------------------------------------
// CORS — supports multiple frontend origins via CLIENT_URLS env var
// ---------------------------------------------------------------------------
const allowedOrigins = env.allowedOrigins;

const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow server-to-server requests (no Origin header) or matching origins.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    callback(new Error(`CORS policy: origin ${origin} is not allowed.`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  exposedHeaders: ["RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"],
  maxAge: 86400, // preflight cache for 24 h
});

// ---------------------------------------------------------------------------
// Input sanitisation
// ---------------------------------------------------------------------------

// Strip NoSQL injection operators ($, .) from request bodies/query/params.
const mongoSanitizeMiddleware = mongoSanitize({
  replaceWith: "_",     // replace rather than remove so validation still runs
  onSanitize: ({ req, key }) => {
    // Logging handled by logger in real apps; keeping it silent here.
  },
});

// Strip XSS from string fields in req.body / req.query / req.params.
const xssMiddleware = xss();

module.exports = {
  helmetMiddleware,
  corsMiddleware,
  mongoSanitizeMiddleware,
  xssMiddleware,
};
