const ApiError = require("../utils/ApiError");
const logger = require("../config/logger");
const env = require("../config/env");

// eslint-disable-next-line no-unused-vars
function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

function normalizeError(err) {
  if (err instanceof ApiError) return err;

  // Mongoose validation error
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new ApiError(400, "Validation failed.", errors);
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    return new ApiError(409, `${field ? `${field} already in use.` : "Duplicate value."}`, [
      { field, message: "Already exists." },
    ]);
  }

  // Mongoose bad ObjectId
  if (err.name === "CastError") {
    return new ApiError(400, `Invalid value for ${err.path}.`);
  }

  // JWT errors
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return new ApiError(401, "Invalid or expired token.");
  }

  // Multer errors
  if (err.name === "MulterError") {
    return new ApiError(400, `File upload error: ${err.message}`);
  }

  return new ApiError(500, err.message || "Internal Server Error.", [], false);
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const apiError = normalizeError(err);

  if (!apiError.isOperational || apiError.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${err.stack || err.message}`);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} -> ${apiError.statusCode} ${apiError.message}`);
  }

  const response = {
    success: false,
    message: apiError.message,
  };
  if (apiError.errors && apiError.errors.length) response.errors = apiError.errors;
  if (env.nodeEnv === "development" && !apiError.isOperational) response.stack = err.stack;

  res.status(apiError.statusCode).json(response);
}

module.exports = { notFoundHandler, errorHandler };
