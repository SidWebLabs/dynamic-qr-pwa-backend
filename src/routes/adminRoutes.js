const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");
const validate = require("../middlewares/validateMiddleware");
const joiValidation = require("../validations/joiValidation");
const authMiddleware = require("../middlewares/authentication");
const { USER_ROLES } = require("../lib/constant");

router.use(authMiddleware(USER_ROLES.ADMIN));

router.get("/dashboard", adminController.getDashboard);
router.get("/analytics", adminController.getAnalytics);
router.get("/payments", adminController.listPayments);
router.get("/users", adminController.listUsers);
router.post(
    "/users",
    validate(joiValidation.adminCreateUser),
    adminController.createUser
);
router.patch(
    "/users/:id",
    validate(joiValidation.adminUpdateUser),
    adminController.updateUser
);

module.exports = router;