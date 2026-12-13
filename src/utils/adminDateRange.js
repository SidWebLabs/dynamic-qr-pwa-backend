const VALID = new Set([
    "all",
    "today",
    "yesterday",
    "7d",
    "30d",
    "this_month",
    "last_month",
    "this_year",
    "last_year",
    "custom",
]);

/** Calendar date YYYY-MM-DD in Asia/Kolkata */
function istCalendarDate(date = new Date()) {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

function parseYmd(str) {
    const [y, m, d] = str.split("-").map(Number);
    if (!y || !m || !d) throw new Error("Invalid date format");
    return { y, m, d };
}

/** Start of calendar day in IST, as UTC Date */
function istDayStart(yyyyMmDd) {
    const { y, m, d } = parseYmd(yyyyMmDd);
    return new Date(Date.UTC(y, m - 1, d, -5, -30, 0, 0));
}

/** End of calendar day in IST, as UTC Date */
function istDayEnd(yyyyMmDd) {
    const { y, m, d } = parseYmd(yyyyMmDd);
    return new Date(Date.UTC(y, m - 1, d, 18, 29, 59, 999));
}

function addDaysYmd(yyyyMmDd, days) {
    const start = istDayStart(yyyyMmDd);
    start.setUTCDate(start.getUTCDate() + days);
    return istCalendarDate(start);
}

function monthBoundsIST(year, monthIndex) {
    const from = `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;
    const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const to = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    return { from, to };
}

function istYearMonth() {
    const today = istCalendarDate();
    const [y, m] = today.split("-").map(Number);
    return { y, m: m - 1 };
}

exports.resolveAdminDateRange = (query = {}) => {
    let period = (query.period || "7d").toLowerCase();
    if (!VALID.has(period)) period = "7d";

    const today = istCalendarDate();

    let fromStr;
    let toStr;

    switch (period) {
        case "all":
            fromStr = "2020-01-01";
            toStr = today;
            break;
        case "today":
            fromStr = today;
            toStr = today;
            break;
        case "yesterday":
            fromStr = addDaysYmd(today, -1);
            toStr = fromStr;
            break;
        case "7d":
            fromStr = addDaysYmd(today, -6);
            toStr = today;
            break;
        case "30d":
            fromStr = addDaysYmd(today, -29);
            toStr = today;
            break;
        case "this_month": {
            const { y, m } = istYearMonth();
            ({ from: fromStr, to: toStr } = monthBoundsIST(y, m));
            break;
        }
        case "last_month": {
            const { y, m } = istYearMonth();
            const ly = m === 0 ? y - 1 : y;
            const lm = m === 0 ? 11 : m - 1;
            ({ from: fromStr, to: toStr } = monthBoundsIST(ly, lm));
            break;
        }
        case "this_year": {
            const { y } = istYearMonth();
            fromStr = `${y}-01-01`;
            toStr = `${y}-12-31`;
            break;
        }
        case "last_year": {
            const { y } = istYearMonth();
            fromStr = `${y - 1}-01-01`;
            toStr = `${y - 1}-12-31`;
            break;
        }
        case "custom": {
            fromStr = query.from;
            toStr = query.to || query.from;
            if (!fromStr) {
                throw new Error("Custom range requires from date (YYYY-MM-DD)");
            }
            if (!toStr) toStr = fromStr;
            if (fromStr > toStr) {
                throw new Error("From date must be on or before to date");
            }
            break;
        }
        default:
            fromStr = addDaysYmd(today, -6);
            toStr = today;
    }

    return {
        period,
        from: fromStr,
        to: toStr,
        start: istDayStart(fromStr),
        end: istDayEnd(toStr),
    };
};