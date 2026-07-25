const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const ApiError = require("../utils/ApiError");
const { Category, SubCategory } = require("../models");
const mediaService = require("../services/media.service");

// GET /api/v1/categories (guest-accessible)
const listCategories = asyncHandler(async (req, res) => {
  const filter = req.user?.role === "super_admin" ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ order: 1, createdAt: 1 });
  return apiResponse(res, 200, "Categories fetched.", categories);
});

// GET /api/v1/categories/:id/sub-categories (guest-accessible)
const listSubCategories = asyncHandler(async (req, res) => {
  const filter = { category: req.params.id, isActive: true };
  const subCategories = await SubCategory.find(filter).sort({ order: 1, createdAt: 1 });
  return apiResponse(res, 200, "Sub-categories fetched.", subCategories);
});

// POST /api/v1/categories (super_admin only)
const createCategory = asyncHandler(async (req, res) => {
  let image = { url: null, publicId: null };
  if (req.file) image = await mediaService.uploadBuffer(req.file.buffer, { folder: "categories", resourceType: "image" });

  const category = await Category.create({
    name: req.body.name,
    description: req.body.description,
    image,
    order: req.body.order || 0,
    createdBy: req.user._id,
  });

  return apiResponse(res, 201, "Category created.", { category });
});

// PATCH /api/v1/categories/:id (super_admin only)
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound("Category not found.");

  ["name", "description", "order"].forEach((field) => {
    if (req.body[field] !== undefined) category[field] = req.body[field];
  });

  if (req.file) {
    const oldPublicId = category.image?.publicId;
    category.image = await mediaService.uploadBuffer(req.file.buffer, { folder: "categories", resourceType: "image" });
    if (oldPublicId) await mediaService.deleteAsset(oldPublicId);
  }

  await category.save();
  return apiResponse(res, 200, "Category updated.", { category });
});

// PATCH /api/v1/categories/:id/toggle (super_admin only)
const toggleCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound("Category not found.");
  category.isActive = !category.isActive;
  await category.save();
  return apiResponse(res, 200, `Category ${category.isActive ? "enabled" : "disabled"}.`, { category });
});

// DELETE /api/v1/categories/:id (super_admin only)
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound("Category not found.");

  await SubCategory.deleteMany({ category: category._id });
  await category.deleteOne();
  if (category.image?.publicId) await mediaService.deleteAsset(category.image.publicId);

  return apiResponse(res, 200, "Category deleted.");
});

// POST /api/v1/categories/:id/sub-categories (super_admin only)
const createSubCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw ApiError.notFound("Parent category not found.");

  let image = { url: null, publicId: null };
  if (req.file) image = await mediaService.uploadBuffer(req.file.buffer, { folder: "sub-categories", resourceType: "image" });

  const subCategory = await SubCategory.create({
    name: req.body.name,
    description: req.body.description,
    category: category._id,
    image,
    order: req.body.order || 0,
    createdBy: req.user._id,
  });

  return apiResponse(res, 201, "Sub-category created.", { subCategory });
});

// DELETE /api/v1/sub-categories/:id (super_admin only)
const deleteSubCategory = asyncHandler(async (req, res) => {
  const subCategory = await SubCategory.findById(req.params.id);
  if (!subCategory) throw ApiError.notFound("Sub-category not found.");
  await subCategory.deleteOne();
  return apiResponse(res, 200, "Sub-category deleted.");
});

module.exports = {
  listCategories,
  listSubCategories,
  createCategory,
  updateCategory,
  toggleCategory,
  deleteCategory,
  createSubCategory,
  deleteSubCategory,
};
