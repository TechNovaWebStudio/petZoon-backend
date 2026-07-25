const { verifyAccessToken } = require("../utils/jwt");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { User } = require("../models");
const { ACCOUNT_STATUS } = require("../constants");

function extractToken(req) {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) return header.split(" ")[1];
  return null;
}

/**
 * Requires a valid access token. Used for every action a Guest cannot do
 * (like, comment, share, save, report, follow, upload, admin routes, ...).
 */
const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    throw ApiError.unauthorized("Please login first.");
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized("Session expired or invalid token. Please login again.");
  }

  const user = await User.findById(decoded.sub).select("+password");
  if (!user || user.isDeleted) {
    throw ApiError.unauthorized("Account not found.");
  }
  if (user.accountStatus === ACCOUNT_STATUS.BANNED) {
    throw ApiError.forbidden("Your account has been banned.");
  }
  if (user.accountStatus === ACCOUNT_STATUS.SUSPENDED) {
    throw ApiError.forbidden("Your account is suspended.");
  }

  req.user = user;
  next();
});

/**
 * Attaches req.user if a valid token is present, but never throws.
 * Used on Guest-accessible endpoints (feed, explore, search, ...) where
 * behaviour can be personalised for logged-in users without requiring login.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);
    if (user && !user.isDeleted && user.accountStatus === ACCOUNT_STATUS.ACTIVE) {
      req.user = user;
    }
  } catch (err) {
    // Invalid/expired token on an optional route just means "treat as guest".
  }
  next();
});

module.exports = { requireAuth, optionalAuth };
