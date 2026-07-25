const router = require("express").Router();
const searchController = require("../controllers/search.controller");
const { optionalAuth } = require("../middleware/auth");

router.get("/", optionalAuth, searchController.search);

module.exports = router;
