const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const commonFields = require("../utils/commonFields");

const UserMaster = sequelize.define(
    "user_master",
    {
        id: {
            type: DataTypes.BIGINT,
            primaryKey: true,
            autoIncrement: true,
        },

        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },

        mobile_no: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
        },

        pin: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },

        max_account_limit: {
            type: DataTypes.INTEGER,
            defaultValue: 3,
        },

        role_id: {
            type: DataTypes.BIGINT,
            allowNull: true,
            references: {
                model: "role_master",
                key: "id",
            },
        },

        ...commonFields,
    },
    {
        freezeTableName: true,
        timestamps: false,
    }
);

const RoleMaster = require("./RoleMaster");

UserMaster.belongsTo(RoleMaster, { foreignKey: "role_id", as: "role" });

module.exports = UserMaster;