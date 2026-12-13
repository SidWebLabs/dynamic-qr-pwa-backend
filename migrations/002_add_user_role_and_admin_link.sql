-- role_id only: 1 = ADMIN, 2 = USER (see src/utils/rolesMaster.js)
-- Safe to re-run on Neon (idempotent).

CREATE TABLE IF NOT EXISTS role_master (
    id          BIGSERIAL PRIMARY KEY,
    role_name   VARCHAR(100) NOT NULL,
    created_by  INTEGER NULL,
    modified_by INTEGER NULL,
    created_on  TIMESTAMPTZ NULL DEFAULT NOW(),
    modified_on TIMESTAMPTZ NULL DEFAULT NOW(),
    is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO role_master (id, role_name, is_active, created_on)
SELECT 1, 'ADMIN', TRUE, NOW()
WHERE NOT EXISTS (SELECT 1 FROM role_master WHERE id = 1);

INSERT INTO role_master (id, role_name, is_active, created_on)
SELECT 2, 'USER', TRUE, NOW()
WHERE NOT EXISTS (SELECT 1 FROM role_master WHERE id = 2);

SELECT setval(
    pg_get_serial_sequence('role_master', 'id'),
    GREATEST((SELECT COALESCE(MAX(id), 1) FROM role_master), 2)
);

UPDATE role_master SET role_name = TRIM(role_name);

ALTER TABLE user_master
    ADD COLUMN IF NOT EXISTS role_id BIGINT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'user_master_role_id_fkey'
    ) THEN
        ALTER TABLE user_master
            ADD CONSTRAINT user_master_role_id_fkey
            FOREIGN KEY (role_id) REFERENCES role_master (id)
            ON UPDATE CASCADE;
    END IF;
END $$;

UPDATE user_master SET role_id = 2 WHERE role_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_user_master_role_id ON user_master (role_id);

-- Promote admin (edit mobile, run once):
-- UPDATE user_master SET role_id = 1 WHERE mobile_no = '9850818859';