const { Op, QueryTypes } = require("sequelize");
const sequelize = require("../config/database");
const UserMaster = require("../models/UserMaster");
const UserQrHistoryMaster = require("../models/UserQrHistoryMaster");
const { ROLES } = require("../utils/rolesMaster");
const { resolveAdminDateRange } = require("../utils/adminDateRange");

async function sumSplitInRange(start, end) {
    try {
        const rows = await sequelize.query(
            `SELECT COALESCE(SUM(total_amount), 0)::float AS total,
                    COUNT(*)::int AS cnt
             FROM user_split_payment_master
             WHERE is_active = true
               AND created_on BETWEEN :start AND :end`,
            { replacements: { start, end }, type: QueryTypes.SELECT }
        );
        return {
            revenue: Number(rows[0]?.total ?? 0),
            count: Number(rows[0]?.cnt ?? 0),
        };
    } catch {
        return { revenue: 0, count: 0 };
    }
}

async function qrStatsInRange(start, end) {
    const where = {
        is_active: true,
        created_on: { [Op.between]: [start, end] },
    };
    const [count, sum] = await Promise.all([
        UserQrHistoryMaster.count({ where }),
        UserQrHistoryMaster.sum("amount", { where }),
    ]);
    return { count, revenue: Number(sum ?? 0) };
}

exports.getAnalytics = async (query = {}) => {
    const range = resolveAdminDateRange(query);
    const { start, end, period, from, to } = range;

    const userWhere = {
        role_id: ROLES.USER.id,
        is_active: true,
    };

    const [totalUsers, newUsersInPeriod, qrPeriod, splitPeriod] = await Promise.all([
        UserMaster.count({ where: userWhere }),
        UserMaster.count({
            where: {
                ...userWhere,
                created_on: { [Op.between]: [start, end] },
            },
        }),
        qrStatsInRange(start, end),
        sumSplitInRange(start, end),
    ]);

    const periodRevenue = qrPeriod.revenue + splitPeriod.revenue;
    const periodQrCount = qrPeriod.count + splitPeriod.count;

    const revenueByDay = await sequelize.query(
        `SELECT DATE(created_on AT TIME ZONE 'Asia/Kolkata') AS day,
                COUNT(*)::int AS qr_count,
                COALESCE(SUM(amount), 0)::float AS revenue
         FROM user_qr_history_master
         WHERE is_active = true
           AND created_on BETWEEN :start AND :end
         GROUP BY DATE(created_on AT TIME ZONE 'Asia/Kolkata')
         ORDER BY day ASC`,
        { replacements: { start, end }, type: QueryTypes.SELECT }
    );

    const topUsers = await sequelize.query(
        `SELECT u.id,
                u.name,
                u.mobile_no,
                COUNT(h.id)::int AS payment_count,
                COALESCE(SUM(h.amount), 0)::float AS total_revenue
         FROM user_qr_history_master h
         INNER JOIN user_master u ON u.id = h.user_id
         WHERE h.is_active = true
           AND u.is_active = true
           AND u.role_id = :userRole
           AND h.created_on BETWEEN :start AND :end
         GROUP BY u.id, u.name, u.mobile_no
         ORDER BY total_revenue DESC, payment_count DESC
         LIMIT 10`,
        {
            replacements: { userRole: ROLES.USER.id, start, end },
            type: QueryTypes.SELECT,
        }
    );

    return {
        range: { period, from, to },
        overview: {
            totalUsers,
            newUsersInPeriod,
            periodRevenue,
            periodQrCount,
        },
        revenueByDay,
        topUsers,
    };
};

const PAGE_SIZE_DEFAULT = 20;

exports.listPayments = async (filters = {}) => {
    const { user_id } = filters;
    const page = Math.max(1, parseInt(filters.page, 10) || 1);
    const pageSize = PAGE_SIZE_DEFAULT;
    const offset = (page - 1) * pageSize;

    let start;
    let end;
    let rangeMeta = null;

    if (filters.period || filters.from) {
        const range = resolveAdminDateRange(filters);
        start = range.start;
        end = range.end;
        rangeMeta = { period: range.period, from: range.from, to: range.to };
    } else if (filters.date) {
        const range = resolveAdminDateRange({
            period: "custom",
            from: filters.date,
            to: filters.date,
        });
        start = range.start;
        end = range.end;
        rangeMeta = { period: "custom", from: range.from, to: range.to };
    } else {
        const range = resolveAdminDateRange({ period: "7d" });
        start = range.start;
        end = range.end;
        rangeMeta = { period: range.period, from: range.from, to: range.to };
    }

    const replacements = { pageSize, offset, start, end };
    const userClause = user_id ? " AND h.user_id = :user_id" : "";
    if (user_id) replacements.user_id = user_id;

    const baseWhere = `h.is_active = true AND h.created_on BETWEEN :start AND :end ${userClause}`;

    const countRows = await sequelize.query(
        `SELECT COUNT(*)::int AS total
         FROM user_qr_history_master h
         WHERE ${baseWhere}`,
        { replacements, type: QueryTypes.SELECT }
    );
    const total = countRows[0]?.total ?? 0;

    const items = await sequelize.query(
        `SELECT h.id,
                h.amount::float AS amount,
                h.created_on,
                h.owner_name,
                h.owner_upi_id,
                h.note,
                u.id AS user_id,
                u.name AS user_name,
                u.mobile_no AS user_mobile
         FROM user_qr_history_master h
         INNER JOIN user_master u ON u.id = h.user_id
         WHERE ${baseWhere}
         ORDER BY h.created_on DESC
         LIMIT :pageSize OFFSET :offset`,
        { replacements, type: QueryTypes.SELECT }
    );

    return {
        items,
        range: rangeMeta,
        pagination: {
            page,
            pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
        },
    };
};