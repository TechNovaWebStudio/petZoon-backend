const router = require("express").Router();

router.use("/auth", require("./auth.routes"));
router.use("/users", require("./user.routes"));
router.use("/breeders", require("./breeder.routes"));
router.use("/posts", require("./post.routes"));
router.use("/shorts", require("./short.routes"));
router.use("/comments", require("./comment.routes"));
router.use("/categories", require("./category.routes"));
router.use("/sub-categories", require("./subCategory.routes"));
router.use("/reports", require("./report.routes"));
router.use("/notifications", require("./notification.routes"));
router.use("/search", require("./search.routes"));
router.use("/settings", require("./settings.routes"));
router.use("/admin", require("./admin.routes"));

router.get("/health", (req, res) => res.status(200).json({ success: true, message: "Aqua Bits API is healthy." }));

module.exports = router;
