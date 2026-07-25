const crypto = require("crypto");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../utils/jwt");
const { RefreshToken } = require("../models");
const env = require("../config/env");
const ApiError = require("../utils/ApiError");

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function msFromExpiry(expiresIn) {
  // very small helper for "30d" / "15m" style strings
  const match = /^(\d+)([smhd])$/.exec(expiresIn);
  if (!match) return 30 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2]];
  return value * unit;
}

/**
 * Issues a new access + refresh token pair for a user and persists the
 * refresh token (hashed) so it can later be rotated or revoked.
 */
async function issueTokenPair(user, meta = {}) {
  const payload = { sub: user._id.toString(), role: user.role };

  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(refreshToken),
    userAgent: meta.userAgent || null,
    ip: meta.ip || null,
    expiresAt: new Date(Date.now() + msFromExpiry(env.jwt.refreshExpiresIn)),
  });

  return { accessToken, refreshToken };
}

/**
 * Refresh token rotation: verifies the incoming token, checks it hasn't
 * already been revoked/rotated (re-use = possible theft -> revoke all),
 * then issues a brand-new pair and marks the old one as rotated.
 */
async function rotateRefreshToken(oldRefreshToken, meta = {}) {
  let decoded;
  try {
    decoded = verifyRefreshToken(oldRefreshToken);
  } catch (err) {
    throw ApiError.unauthorized("Invalid or expired refresh token. Please login again.");
  }

  const oldHash = hashToken(oldRefreshToken);
  const stored = await RefreshToken.findOne({ tokenHash: oldHash });

  if (!stored || stored.isRevoked) {
    // Possible token re-use / theft — revoke every session for this user as a precaution.
    if (stored) {
      await RefreshToken.updateMany({ user: stored.user, isRevoked: false }, { isRevoked: true });
    }
    throw ApiError.unauthorized("Refresh token has been revoked. Please login again.");
  }

  const { User } = require("../models");
  const user = await User.findById(decoded.sub);
  if (!user || user.isDeleted) throw ApiError.unauthorized("Account not found.");

  const payload = { sub: user._id.toString(), role: user.role };
  const newAccessToken = signAccessToken(payload);
  const newRefreshToken = signRefreshToken(payload);
  const newHash = hashToken(newRefreshToken);

  stored.isRevoked = true;
  stored.replacedByHash = newHash;
  await stored.save();

  await RefreshToken.create({
    user: user._id,
    tokenHash: newHash,
    userAgent: meta.userAgent || null,
    ip: meta.ip || null,
    expiresAt: new Date(Date.now() + msFromExpiry(env.jwt.refreshExpiresIn)),
  });

  return { user, accessToken: newAccessToken, refreshToken: newRefreshToken };
}

async function revokeRefreshToken(refreshToken) {
  const hash = hashToken(refreshToken);
  await RefreshToken.updateOne({ tokenHash: hash }, { isRevoked: true });
}

async function revokeAllUserSessions(userId) {
  await RefreshToken.updateMany({ user: userId, isRevoked: false }, { isRevoked: true });
}

module.exports = {
  issueTokenPair,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserSessions,
  hashToken,
};
