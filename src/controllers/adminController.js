const sequelize = require("../config/database");
const adminService = require("../services/adminService");
const logger = require("nirmitee-logger");

exports.getDashboard = async (req, res) => {
    try {
        const [users, stats] = await Promise.all([
            adminService.listUsersForAdmin(),
            adminService.getAdminStats(),
        ]);

        return res.status(200).json({
            success: true,
            message: "Dashboard loaded",
            data: { users, stats },
        });
    } catch (error) {
        logger.error({ message: error.message });
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.listUsers = async (req, res) => {
    try {
        const users = await adminService.listUsersForAdmin();
        return res.status(200).json({
            success: true,
            message: "Users fetched",
            data: users,
        });
    } catch (error) {
        logger.error({ message: error.message });
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.createUser = async (req, res) => {
    let transaction = await sequelize.transaction({ autocommit: false });
    try {
        const user = await adminService.createUserForAdmin(
            req.user.user_id,
            req.body,
            { transaction }
        );

        await transaction.commit();
        return res.status(201).json({
            success: true,
            message: "User created successfully",
            data: user,
        });
    } catch (error) {
        await transaction.rollback();
        logger.error({ message: error.message });
        const status = error.message.includes("already exists") ? 409 : 500;
        return res.status(status).json({
            success: false,
            message: error.message,
        });
    } finally {
        await transaction.cleanup();
    }
};