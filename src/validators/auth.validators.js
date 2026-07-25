const { body } = require("express-validator");

const registerValidator = [
  body("fullName").trim().notEmpty().withMessage("Full name is required.").isLength({ max: 100 }),
  body("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required.")
    .isLength({ min: 3, max: 30 })
    .withMessage("Username must be between 3 and 30 characters.")
    .matches(/^[a-zA-Z0-9_.]+$/)
    .withMessage("Username can only contain letters, numbers, dots and underscores.")
    .toLowerCase(),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("A valid email address is required.")
    .normalizeEmail(),
  // Accept both 'phone' and 'phoneNumber' for API flexibility
  body("phoneNumber")
    .if((value, { req }) => !req.body.phone)
    .trim()
    .notEmpty()
    .withMessage("Phone number is required."),
  body("phone")
    .if((value, { req }) => !req.body.phoneNumber)
    .trim()
    .notEmpty()
    .withMessage("Phone number is required."),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters.")
    .matches(/[A-Z]/)
    .withMessage("Password must contain at least one uppercase letter.")
    .matches(/[a-z]/)
    .withMessage("Password must contain at least one lowercase letter.")
    .matches(/[0-9]/)
    .withMessage("Password must contain at least one number.")
    .matches(/[!@#$%^&*()_+\-=\[\]{}|;':",./<>?]/)
    .withMessage("Password must contain at least one special character."),
  body("confirmPassword").custom((value, { req }) => {
    if (value !== req.body.password) throw new Error("Passwords do not match.");
    return true;
  }),
  body("country").trim().notEmpty().withMessage("Country is required."),
  body("state").trim().notEmpty().withMessage("State is required."),
  body("district").trim().notEmpty().withMessage("District is required."),
];

const loginValidator = [
  body("identifier").trim().notEmpty().withMessage("Email or username is required."),
  body("password").notEmpty().withMessage("Password is required."),
];

const changePasswordValidator = [
  body("currentPassword").notEmpty().withMessage("Current password is required."),
  body("newPassword").isLength({ min: 8 }).withMessage("New password must be at least 8 characters."),
];

const refreshTokenValidator = [
  // token is normally read from the httpOnly cookie; body is a fallback for non-browser clients.
];

module.exports = {
  registerValidator,
  loginValidator,
  changePasswordValidator,
  refreshTokenValidator,
};
