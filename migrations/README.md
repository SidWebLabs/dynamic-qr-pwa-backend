# Split Payment Migrations

## Tables

| Table | Purpose |
|-------|---------|
| `user_split_payment_master` | Parent record for a split payment (total amount) |
| `user_split_payment_item_master` | Individual QR parts (3 rows, each amount ≤ 2000) |

Regular single QRs still use `user_qr_history_master`.

## Rule

- Amount **> ₹2000** and **< ₹5000** → split into **3** random parts (each ≤ ₹2000)
- Otherwise → normal `/history` single QR

## Run migration (PostgreSQL)

From `dynamic-qr-pwa-backend`:

```bash
# Option A — using psql with DATABASE_URL from .env
psql "$DATABASE_URL" -f migrations/001_create_split_payment_tables.sql
```

On Windows PowerShell:

```powershell
# Load DATABASE_URL from .env first, or paste connection string:
psql "YOUR_DATABASE_URL_HERE" -f migrations/001_create_split_payment_tables.sql
```

Or open the SQL file in your DB GUI (Neon / Supabase / pgAdmin) and execute it.

## Verify

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_name IN (
  'user_split_payment_master',
  'user_split_payment_item_master'
);
```

## Admin users & roles (`002_add_user_role_and_admin_link.sql`)

Adds to `user_master`:

| Column | Purpose |
|--------|---------|
| `role_id` | FK → `role_master` — **`1` = admin**, **`2` = all other users** |

Admin dashboard lists every active user with `role_id = 2`. No `admin_id` column.

**Recommended (no `psql` needed)** — from `dynamic-qr-pwa-backend`:

```powershell
node scripts/run-migration-002.js
```

Or paste `migrations/002_add_user_role_and_admin_link.sql` into **Neon → SQL Editor** and run the **whole** script.

If the old script failed, common causes were: `role_master` table missing, `ON CONFLICT` with odd existing data, or running only part of a `BEGIN…COMMIT` block. The updated `002` file is idempotent and fixes those.

```powershell
psql "YOUR_DATABASE_URL_HERE" -f migrations/002_add_user_role_and_admin_link.sql
```

Promote your first admin (change mobile):

```sql
UPDATE user_master SET role_id = 1 WHERE mobile_no = 'YOUR_ADMIN_MOBILE';
```

If Neon still shows **`admin_id`** (from an older `002`), remove it:

```powershell
node scripts/run-migration-003.js
```

Or in **Neon SQL Editor**, run:

```sql
ALTER TABLE user_master DROP CONSTRAINT IF EXISTS user_master_admin_id_fkey;
DROP INDEX IF EXISTS idx_user_master_admin_id;
ALTER TABLE user_master DROP COLUMN IF EXISTS admin_id;
```

Admin UI: `/admin/login` → dashboard at `/admin`. APIs: `GET/POST /api/admin/users` (Bearer token with `role: admin`).

## After migration

1. Restart backend: `npm run dev`
2. Generate a QR with amount e.g. `2499` or `3500`
3. You should get 3 QRs; History shows a **Split** card
4. Amounts ≤ 2000 still save to normal history
