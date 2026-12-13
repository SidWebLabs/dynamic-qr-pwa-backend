const { Op } = require("sequelize");
const UserMaster = require("../models/UserMaster");
const RoleMaster = require("../models/RoleMaster");
const logger = require("nirmitee-logger");
const { ROLES } = require("../utils/rolesMaster");

exports.listUsersForAdmin = async (adminUserId) => {
    const users = await UserMaster.findAll({
        where: {
            admin_id: adminUserId,
            role_id: ROLES.USER.id,
            is_active: true,
        },
        attributes: {
            exclude: ["pin"],
        },
        include: [
            {
                model: RoleMaster,
                as: "role",
                attributes: ["id", "role_name"],
                required: false,
            },
        ],
        order: [["created_on", "DESC"]],
    });

    return users;
};

exports.createUserForAdmin = async (adminUserId, payload, options) => {
    const { name, mobile_no, pin, max_account_limit } = payload;
    const { transaction } = options;

    const existing = await UserMaster.findOne({
        where: { mobile_no, is_active: true },
        transaction,
    });

    if (existing) {
        throw new Error("User with this mobile number already exists");
    }

    const user = await UserMaster.create(
        {
            name: name.trim(),
            mobile_no: mobile_no.trim(),
            pin: parseInt(pin, 10),
            max_account_limit: max_account_limit ?? 3,
            role_id: ROLES.USER.id,
            admin_id: adminUserId,
            is_active: true,
            created_by: adminUserId,
        },
        { transaction }
    );

    logger.info({
        message: "Admin created user",
        adminUserId,
        mobile_no,
    });

    const safe = user.toJSON();
    delete safe.pin;
    return safe;
};

exports.getAdminStats = async (adminUserId) => {
    const total = await UserMaster.count({
        where: {
            admin_id: adminUserId,
            role_id: ROLES.USER.id,
            is_active: true,
        },
    });

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const addedThisWeek = await UserMaster.count({
        where: {
            admin_id: adminUserId,
            role_id: ROLES.USER.id,
            is_active: true,
            created_on: { [Op.gte]: weekAgo },
        },
    });

    return { total, addedThisWeek };
};