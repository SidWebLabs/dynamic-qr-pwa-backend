require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

const sqlPath = path.join(__dirname, "..", "migrations", "003_drop_admin_id.sql");

async function main() {
  const c = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await c.connect();

  const sql = fs.readFileSync(sqlPath, "utf8");

  try {
    await c.query(sql);
    console.log("Migration 003: SUCCESS — admin_id removed from user_master");
  } catch (e) {
    console.error("Migration 003: FAILED");
    console.error(e.message);
    if (e.detail) console.error("detail:", e.detail);
    process.exitCode = 1;
  }

  const cols = await c.query(
    `SELECT column_name FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'user_master'
     ORDER BY ordinal_position`
  );
  console.log("\nuser_master columns now:");
  console.log(cols.rows.map((r) => r.column_name).join(", "));

  const hasAdminId = cols.rows.some((r) => r.column_name === "admin_id");
  if (hasAdminId) {
    console.error("\nStill has admin_id — check Neon branch / DATABASE_URL matches console.");
  } else {
    console.log("\n✓ admin_id is gone. Only role_id is used for roles.");
  }

  await c.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});