const router = require("express").Router();
const authRoutes = require("./authRoutes");
const accountRoutes = require("./accountRoutes");
const historyRoutes = require("./historyRoutes");
const splitPaymentRoutes = require("./splitPaymentRoutes");
const adminRoutes = require("./adminRoutes");

router.use("/auth", authRoutes);
router.use("/accounts", accountRoutes);
router.use("/history", historyRoutes);
router.use("/split-payments", splitPaymentRoutes);
router.use("/admin", adminRoutes);

module.exports = router;