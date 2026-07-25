const ApiError = require("../utils/ApiError");

/**
 * restrictTo("breeder", "super_admin") — must be used AFTER requireAuth.
 * Guest (no req.user) is already handled by requireAuth returning 401.
 */
const restrictTo = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized("Please login first."));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden("You do not have permission to perform this action."));
  }
  next();
};

module.exports = { restrictTo };
