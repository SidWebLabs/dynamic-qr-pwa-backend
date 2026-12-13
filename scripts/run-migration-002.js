require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const sqlPath = path.join(__dirname, "..", "migrations", "002_add_user_role_and_admin_link.sql");

async function main() {
  const c = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await c.connect();

  const sql = fs.readFileSync(sqlPath, "utf8");

  try {
    await c.query(sql);
    console.log("Migration 002: SUCCESS");
  } catch (e) {
    console.error("Migration 002: FAILED");
    console.error("message:", e.message);
    if (e.detail) console.error("detail:", e.detail);
    if (e.hint) console.error("hint:", e.hint);
    if (e.code) console.error("code:", e.code);
  }

  const tables = await c.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND table_name IN ('role_master', 'user_master')`
  );
  console.log("\nTables:", tables.rows.map((r) => r.table_name).join(", ") || "(none)");

  const roleExists = tables.rows.some((r) => r.table_name === "role_master");
  if (roleExists) {
    const cols = await c.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'role_master' ORDER BY ordinal_position`
    );
    console.log("role_master columns:", cols.rows.map((r) => r.column_name).join(", "));
    const roles = await c.query("SELECT id, role_name, is_active FROM role_master ORDER BY id");
    console.log("role_master rows:", roles.rows);
  } else {
    console.log("role_master: TABLE MISSING — create it first (see migrations/002_neon_safe.sql)");
  }

  const userExists = tables.rows.some((r) => r.table_name === "user_master");
  if (userExists) {
    const cols = await c.query(
      `SELECT column_name FROM information_schema.columns
       WHERE table_name = 'user_master' AND column_name = 'role_id'`
    );
    console.log("user_master.role_id:", cols.rows.length ? "present" : "missing");

    const adminCol = await c.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = 'user_master' AND column_name = 'admin_id'`
    );
    if (adminCol.rows.length) {
      console.log("user_master.admin_id: still present → run: node scripts/run-migration-003.js");
    }
  }

  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});