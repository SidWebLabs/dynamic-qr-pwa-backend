const sequelize = require("../config/database");
const adminService = require("../services/adminService");
const adminAnalyticsService = require("../services/adminAnalyticsService");
const logger = require("nirmitee-logger");

exports.getDashboard = async (req, res) => {
    try {
        const [userPage, stats] = await Promise.all([
            adminService.listUsersForAdmin({ page: 1 }),
            adminService.getAdminStats(),
        ]);

        return res.status(200).json({
            success: true,
            message: "Dashboard loaded",
            data: { users: userPage.items, stats },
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
        const data = await adminService.listUsersForAdmin({
            page: req.query.page,
        });
        return res.status(200).json({
            success: true,
            message: "Users fetched",
            data,
        });
    } catch (error) {
        logger.error({ message: error.message });
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getAnalytics = async (req, res) => {
    try {
        const data = await adminAnalyticsService.getAnalytics(req.query);
        return res.status(200).json({
            success: true,
            message: "Analytics loaded",
            data,
        });
    } catch (error) {
        logger.error({ message: error.message });
        const status = error.message.includes("date") ? 400 : 500;
        return res.status(status).json({
            success: false,
            message: error.message,
        });
    }
};

exports.listPayments = async (req, res) => {
    try {
        const data = await adminAnalyticsService.listPayments({
            user_id: req.query.user_id,
            date: req.query.date,
            period: req.query.period,
            from: req.query.from,
            to: req.query.to,
            page: req.query.page,
        });
        return res.status(200).json({
            success: true,
            message: "Payments fetched",
            data,
        });
    } catch (error) {
        logger.error({ message: error.message });
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateUser = async (req, res) => {
    let transaction = await sequelize.transaction({ autocommit: false });
    try {
        const user = await adminService.updateUserForAdmin(
            req.params.id,
            req.body,
            { transaction }
        );
        await transaction.commit();
        return res.status(200).json({
            success: true,
            message: "User updated",
            data: user,
        });
    } catch (error) {
        await transaction.rollback();
        logger.error({ message: error.message });
        const status =
            error.message.includes("not found") ? 404
                : error.message.includes("in use") ? 409
                    : 500;
        return res.status(status).json({
            success: false,
            message: error.message,
        });
    } finally {
        await transaction.cleanup();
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