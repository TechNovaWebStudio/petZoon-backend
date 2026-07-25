const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { User, ActivityLog } = require("../models");
const tokenService = require("../services/token.service");
const env = require("../config/env");

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "strict",
  path: "/api/v1/auth",
};

function setRefreshCookie(res, token) {
  res.cookie(env.jwt.cookieRefreshName, token, {
    ...REFRESH_COOKIE_OPTIONS,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

// POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const {
    fullName, username, email,
    password, country, state, district,
  } = req.body;

  // Accept either 'phone' or 'phoneNumber' — normalize to 'phoneNumber'
  const phoneNumber = req.body.phoneNumber || req.body.phone;
  if (!phoneNumber) throw ApiError.badRequest("Phone number is required.");

  const existing = await User.findOne({ $or: [{ username }, { email }, { phoneNumber }] });
  if (existing) {
    const field = existing.username === username ? "username" : existing.email === email ? "email" : "phoneNumber";
    throw ApiError.conflict(`This ${field} is already registered.`);
  }

  const user = await User.create({
    fullName,
    username,
    email,
    phoneNumber,
    password,
    country,
    state,
    district,
    // avatar upload is handled separately via PATCH /users/me/avatar (multipart)
  });

  // NOTE: email verification / OTP dispatch would be triggered here via a mailer/SMS service.

  return apiResponse(res, 201, "Registration successful. Please verify your email to continue.", {
    user: user.toPublicJSON(),
  });
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;

  const user = await User.findOne({
    $or: [{ email: identifier.toLowerCase() }, { username: identifier.toLowerCase() }],
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    await ActivityLog.create({ action: "LOGIN_FAILED", ip: req.ip, metadata: { identifier } });
    throw ApiError.unauthorized("Invalid credentials.");
  }

  if (user.accountStatus === "banned") throw ApiError.forbidden("Your account has been banned.");
  if (user.accountStatus === "suspended") throw ApiError.forbidden("Your account is suspended.");

  const { accessToken, refreshToken } = await tokenService.issueTokenPair(user, {
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });

  user.lastLoginAt = new Date();
  user.lastLoginIp = req.ip;
  await user.save();

  await ActivityLog.create({ actor: user._id, action: "LOGIN_SUCCESS", ip: req.ip });

  setRefreshCookie(res, refreshToken);
  return apiResponse(res, 200, "Login successful.", { user: user.toPublicJSON(), accessToken });
});

// POST /api/v1/auth/refresh
const refresh = asyncHandler(async (req, res) => {
  const incoming = req.cookies[env.jwt.cookieRefreshName] || req.body.refreshToken;
  if (!incoming) throw ApiError.unauthorized("Refresh token missing.");

  const { user, accessToken, refreshToken } = await tokenService.rotateRefreshToken(incoming, {
    userAgent: req.headers["user-agent"],
    ip: req.ip,
  });

  setRefreshCookie(res, refreshToken);
  return apiResponse(res, 200, "Token refreshed.", { user: user.toPublicJSON(), accessToken });
});

// POST /api/v1/auth/logout
const logout = asyncHandler(async (req, res) => {
  const incoming = req.cookies[env.jwt.cookieRefreshName] || req.body.refreshToken;
  if (incoming) await tokenService.revokeRefreshToken(incoming);
  res.clearCookie(env.jwt.cookieRefreshName, { path: "/api/v1/auth" });
  return apiResponse(res, 200, "Logged out successfully.");
});

// POST /api/v1/auth/logout-all
const logoutAll = asyncHandler(async (req, res) => {
  await tokenService.revokeAllUserSessions(req.user._id);
  res.clearCookie(env.jwt.cookieRefreshName, { path: "/api/v1/auth" });
  return apiResponse(res, 200, "Logged out from all devices.");
});

// GET /api/v1/auth/me
const me = asyncHandler(async (req, res) => {
  return apiResponse(res, 200, "Current user fetched.", { user: req.user.toPublicJSON() });
});

// PATCH /api/v1/auth/change-password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");

  if (!(await user.comparePassword(currentPassword))) {
    throw ApiError.badRequest("Current password is incorrect.");
  }

  user.password = newPassword;
  await user.save();
  await tokenService.revokeAllUserSessions(user._id); // force re-login everywhere

  return apiResponse(res, 200, "Password changed successfully. Please login again.");
});

module.exports = { register, login, refresh, logout, logoutAll, me, changePassword };
