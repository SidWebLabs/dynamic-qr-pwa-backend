const { Op } = require("sequelize");
const UserMaster = require("../models/UserMaster");
const RoleMaster = require("../models/RoleMaster");
const logger = require("nirmitee-logger");
const { ROLES } = require("../utils/rolesMaster");

const userRoleWhere = {
    role_id: ROLES.USER.id,
    is_active: true,
};

const USER_PAGE_SIZE = 20;

exports.listUsersForAdmin = async (options = {}) => {
    const page = Math.max(1, parseInt(options.page, 10) || 1);
    const offset = (page - 1) * USER_PAGE_SIZE;

    const { rows: users, count: total } = await UserMaster.findAndCountAll({
        where: userRoleWhere,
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
        limit: USER_PAGE_SIZE,
        offset,
    });

    return {
        items: users,
        pagination: {
            page,
            pageSize: USER_PAGE_SIZE,
            total,
            totalPages: Math.max(1, Math.ceil(total / USER_PAGE_SIZE)),
        },
    };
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

exports.updateUserForAdmin = async (userId, payload, options) => {
    const { transaction } = options;
    const { name, mobile_no, pin, max_account_limit, is_active } = payload;

    const user = await UserMaster.findOne({
        where: {
            id: userId,
            role_id: ROLES.USER.id,
        },
        transaction,
    });

    if (!user) {
        throw new Error("User not found");
    }

    if (mobile_no && mobile_no !== user.mobile_no) {
        const dup = await UserMaster.findOne({
            where: {
                mobile_no,
                is_active: true,
                id: { [Op.ne]: userId },
            },
            transaction,
        });
        if (dup) {
            throw new Error("Mobile number already in use");
        }
        user.mobile_no = mobile_no.trim();
    }

    if (name !== undefined) user.name = name.trim();
    if (max_account_limit !== undefined) user.max_account_limit = max_account_limit;
    if (is_active !== undefined) user.is_active = is_active;
    if (pin !== undefined && pin !== "") user.pin = parseInt(pin, 10);

    user.modified_on = new Date();
    await user.save({ transaction });

    const safe = user.toJSON();
    delete safe.pin;
    return safe;
};

exports.getAdminStats = async () => {
    const total = await UserMaster.count({
        where: userRoleWhere,
    });

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const addedThisWeek = await UserMaster.count({
        where: {
            ...userRoleWhere,
            created_on: { [Op.gte]: weekAgo },
        },
    });

    return { total, addedThisWeek };
};