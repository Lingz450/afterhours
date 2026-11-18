BEGIN;
ALTER TABLE afterhours.online_members ADD COLUMN IF NOT EXISTS typing_at timestamptz;
COMMIT;
