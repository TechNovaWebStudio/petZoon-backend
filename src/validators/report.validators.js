const { body } = require("express-validator");
const { REPORT_REASONS } = require("../constants");

const createReportValidator = [
  body("reason").isIn(REPORT_REASONS).withMessage(`Reason must be one of: ${REPORT_REASONS.join(", ")}`),
  body("details").optional().isLength({ max: 1000 }),
];

module.exports = { createReportValidator };
