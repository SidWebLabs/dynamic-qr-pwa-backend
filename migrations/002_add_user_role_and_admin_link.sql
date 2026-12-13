-- Link users to roles and to the admin who created them
-- role_master: 1 = ADMIN, 2 = USER (see src/utils/rolesMaster.js)

BEGIN;

INSERT INTO role_master (id, role_name, is_active, created_on)
VALUES
    (1, 'ADMIN', TRUE, NOW()),
    (2, 'USER', TRUE, NOW())
ON CONFLICT (id) DO NOTHING;

ALTER TABLE user_master
    ADD COLUMN IF NOT EXISTS role_id BIGINT NULL REFERENCES role_master (id) ON UPDATE CASCADE,
    ADD COLUMN IF NOT EXISTS admin_id BIGINT NULL REFERENCES user_master (id) ON UPDATE CASCADE ON DELETE SET NULL;

-- Existing rows → regular users
UPDATE user_master SET role_id = 2 WHERE role_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_master_role_id ON user_master (role_id);
CREATE INDEX IF NOT EXISTS idx_user_master_admin_id ON user_master (admin_id);

-- Example: promote one user to admin (replace mobile with your admin mobile)
-- UPDATE user_master SET role_id = 1, admin_id = NULL WHERE mobile_no = '9850818859';

COMMIT;