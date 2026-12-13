-- Remove admin_id (we only use role_id: 1=admin, 2=user)
ALTER TABLE user_master DROP CONSTRAINT IF EXISTS user_master_admin_id_fkey;
DROP INDEX IF EXISTS idx_user_master_admin_id;
ALTER TABLE user_master DROP COLUMN IF EXISTS admin_id;