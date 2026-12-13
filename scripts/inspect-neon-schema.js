require("dotenv").config();
const { Client } = require("pg");

(async () => {
  const c = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await c.connect();

  const pk = await c.query(
    `SELECT tc.table_name, kcu.column_name
     FROM information_schema.table_constraints tc
     JOIN information_schema.key_column_usage kcu
       ON tc.constraint_name = kcu.constraint_name
     WHERE tc.constraint_type = 'PRIMARY KEY'
       AND tc.table_schema = 'public'
       AND tc.table_name IN ('role_master', 'user_master')`
  );
  console.log("Primary keys:", pk.rows);

  const users = await c.query(
    `SELECT id, name, mobile_no, role_id FROM user_master WHERE is_active = true LIMIT 10`
  );
  console.log("users sample:", users.rows);

  await c.end();
})();