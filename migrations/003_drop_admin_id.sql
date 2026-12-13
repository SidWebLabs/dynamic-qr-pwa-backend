-- Optional: only if you already ran an older 002 that added admin_id
ALTER TABLE user_master DROP COLUMN IF EXISTS admin_id;
DROP INDEX IF EXISTS idx_user_master_admin_id;