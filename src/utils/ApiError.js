/**
 * Standard operational error used across the app.
 * Controllers/services should `throw new ApiError(...)` and let the
 * centralised error middleware format the HTTP response.
 */
class ApiError extends Error {
  constructor(statusCode, message, errors = [], isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // array of field-level errors (e.g. from express-validator)
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message = "Bad Request", errors = []) {
    return new ApiError(400, message, errors);
  }
  static unauthorized(message = "Unauthorized. Please login first.") {
    return new ApiError(401, message);
  }
  static forbidden(message = "You do not have permission to perform this action.") {
    return new ApiError(403, message);
  }
  static notFound(message = "Resource not found.") {
    return new ApiError(404, message);
  }
  static conflict(message = "Conflict.") {
    return new ApiError(409, message);
  }
  static internal(message = "Internal Server Error.") {
    return new ApiError(500, message, [], false);
  }
}

module.exports = ApiError;
