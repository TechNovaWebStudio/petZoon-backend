const asyncHandler = require("../utils/asyncHandler");
const apiResponse = require("../utils/apiResponse");
const { Post, Short, Breeder, User, Category } = require("../models");
const { getPagination } = require("../utils/pagination");
const { POST_STATUS } = require("../constants");

// GET /api/v1/search?q=&type=posts|shorts|breeders|users|categories|all (guest-accessible)
const search = asyncHandler(async (req, res) => {
  const q = (req.query.q || "").trim();
  const type = req.query.type || "all";
  const { limit } = getPagination(req.query, 10, 30);

  if (!q) return apiResponse(res, 200, "Search results.", { posts: [], shorts: [], breeders: [], users: [], categories: [] });

  const textFilter = { $text: { $search: q } };
  const results = {};

  const tasks = [];

  if (type === "all" || type === "posts") {
    tasks.push(
      Post.find({ ...textFilter, status: POST_STATUS.PUBLISHED, isDeleted: false })
        .limit(limit)
        .then((r) => (results.posts = r))
    );
  }
  if (type === "all" || type === "shorts") {
    tasks.push(
      Short.find({ ...textFilter, status: POST_STATUS.PUBLISHED, isDeleted: false })
        .limit(limit)
        .then((r) => (results.shorts = r))
    );
  }
  if (type === "all" || type === "breeders") {
    tasks.push(
      Breeder.find({ ...textFilter, isSuspended: false })
        .populate("user", "username fullName avatar")
        .limit(limit)
        .then((r) => (results.breeders = r))
    );
  }
  if (type === "all" || type === "users") {
    tasks.push(
      User.find({ ...textFilter, isDeleted: false })
        .limit(limit)
        .then((r) => (results.users = r.map((u) => u.toPublicJSON())))
    );
  }
  if (type === "all" || type === "categories") {
    tasks.push(
      Category.find({ name: new RegExp(q, "i"), isActive: true })
        .limit(limit)
        .then((r) => (results.categories = r))
    );
  }
  if (type === "all" || type === "tags") {
    tasks.push(
      Post.find({ tags: new RegExp(q, "i"), status: POST_STATUS.PUBLISHED, isDeleted: false })
        .limit(limit)
        .then((r) => (results.postsByTag = r))
    );
  }

  await Promise.all(tasks);

  return apiResponse(res, 200, "Search results.", results);
});

module.exports = { search };
