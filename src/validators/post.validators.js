const { body } = require("express-validator");

const createPostValidator = [
  body("title").trim().notEmpty().withMessage("Title is required.").isLength({ max: 150 }),
  body("category").trim().notEmpty().withMessage("Category is required."),
  body("description").optional().isLength({ max: 3000 }),
];

const createCommentValidator = [
  body("text").trim().notEmpty().withMessage("Comment cannot be empty.").isLength({ max: 1000 }),
];

module.exports = { createPostValidator, createCommentValidator };
