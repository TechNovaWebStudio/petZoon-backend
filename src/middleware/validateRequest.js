const { validationResult } = require("express-validator");
const ApiError = require("../utils/ApiError");

/**
 * Place after an array of express-validator chains:
 *   router.post("/x", [body("email").isEmail()], validateRequest, controller)
 */
function validateRequest(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return next(ApiError.badRequest("Validation failed.", formatted));
  }
  next();
}

module.exports = validateRequest;
