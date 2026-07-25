const { body } = require("express-validator");

const categoryValidator = [
  body("name").trim().notEmpty().withMessage("Category name is required."),
];

const subCategoryValidator = [
  body("name").trim().notEmpty().withMessage("Sub-category name is required."),
  body("category").trim().notEmpty().withMessage("Parent category is required."),
];

module.exports = { categoryValidator, subCategoryValidator };
