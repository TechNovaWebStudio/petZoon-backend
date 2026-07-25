const router = require("express").Router();
const categoryController = require("../controllers/category.controller");
const { requireAuth, optionalAuth } = require("../middleware/auth");
const { restrictTo } = require("../middleware/rbac");
const { imageUpload } = require("../middleware/upload");
const validateRequest = require("../middleware/validateRequest");
const { categoryValidator, subCategoryValidator } = require("../validators/category.validators");
const { ROLES } = require("../constants");

// Guest-accessible
router.get("/", optionalAuth, categoryController.listCategories);
router.get("/:id/sub-categories", categoryController.listSubCategories);

// Super Admin only
router.post(
  "/",
  requireAuth,
  restrictTo(ROLES.SUPER_ADMIN),
  imageUpload.single("image"),
  categoryValidator,
  validateRequest,
  categoryController.createCategory
);
router.patch("/:id", requireAuth, restrictTo(ROLES.SUPER_ADMIN), imageUpload.single("image"), categoryController.updateCategory);
router.patch("/:id/toggle", requireAuth, restrictTo(ROLES.SUPER_ADMIN), categoryController.toggleCategory);
router.delete("/:id", requireAuth, restrictTo(ROLES.SUPER_ADMIN), categoryController.deleteCategory);

router.post(
  "/:id/sub-categories",
  requireAuth,
  restrictTo(ROLES.SUPER_ADMIN),
  imageUpload.single("image"),
  subCategoryValidator,
  validateRequest,
  categoryController.createSubCategory
);

module.exports = router;
