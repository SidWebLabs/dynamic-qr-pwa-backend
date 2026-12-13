const jwt = require("jsonwebtoken");

const UserMaster = require("../models/UserMaster");
const logger = require("nirmitee-logger");
const { ROLES } = require("../utils/rolesMaster");
const { USER_ROLES } = require("../lib/constant");

exports.registerUser = async (
    payload,
    options
) => {
    const { name, mobile_no, pin } = payload;

    const { transaction } = options;

    const existingUser =
        await UserMaster.findOne({
            where: {
                mobile_no,
                is_active: true,
            },
        });

    if (existingUser) {
        logger.error({message: "User already exists", mobile_no});
        throw new Error("User already exists");
    }

    const user = await UserMaster.create(
        {
            name,
            mobile_no,
            pin,
            role_id: ROLES.USER.id,
            admin_id: null,
            is_active: true,
            created_by: null,
        },
        {
            transaction,
        }
    );

    return user;
};

exports.loginUser = async (payload) => {
    const { mobile_no, pin } = payload;

    const user = await UserMaster.findOne({
        where: {
            mobile_no,
            is_active: true,
        },
    });

    if (!user) {
        logger.error({message: "User not found", mobile_no});
        throw new Error("User not found");
    }

    let userPin = parseInt(user?.pin);

    if (userPin !== parseInt(pin)) {
        logger.error({message: "Invalid PIN", mobile_no});
        throw new Error("Invalid PIN");
    }

    const roleId = Number(user.role_id ?? ROLES.USER.id);
    const role =
        roleId === ROLES.ADMIN.id ? USER_ROLES.ADMIN : USER_ROLES.USER;

    const token = jwt.sign(
        {
            user_id: user?.id,
            mobile_no: user?.mobile_no,
            role,
            role_id: roleId,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "30d",
        }
    );

    const safeUser = user.toJSON();
    delete safeUser.pin;
    safeUser.role = role;
    safeUser.role_id = roleId;

    return {
        user: safeUser,
        token,
    };
};