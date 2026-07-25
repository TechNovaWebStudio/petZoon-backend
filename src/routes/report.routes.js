const router = require("express").Router();
const reportController = require("../controllers/report.controller");
const { requireAuth } = require("../middleware/auth");

router.get("/mine", requireAuth, reportController.getMyReports);

module.exports = router;
