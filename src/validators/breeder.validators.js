const { body } = require("express-validator");

const applyBreederValidator = [
  body("businessName").trim().notEmpty().withMessage("Business name is required."),
  body("experience").trim().notEmpty().withMessage("Experience is required."),
  body("phone").trim().notEmpty().withMessage("Phone is required."),
  body("address").trim().notEmpty().withMessage("Address is required."),
  body("country").trim().notEmpty().withMessage("Country is required."),
  body("state").trim().notEmpty().withMessage("State is required."),
  body("district").trim().notEmpty().withMessage("District is required."),
  body("description").trim().notEmpty().withMessage("Description is required.").isLength({ max: 2000 }),
];

const rejectBreederValidator = [
  body("reason").trim().notEmpty().withMessage("Rejection reason is required."),
];

module.exports = { applyBreederValidator, rejectBreederValidator };
