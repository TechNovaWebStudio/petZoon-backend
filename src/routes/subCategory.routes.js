const router = require("express").Router();
const categoryController = require("../controllers/category.controller");
const { requireAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { ROLES } = require("../constants");

router.delete("/:id", requireAuth, restrictTo(ROLES.SUPER_ADMIN), categoryController.deleteSubCategory);

module.exports = router;
