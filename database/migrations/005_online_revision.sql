BEGIN;
ALTER TABLE afterhours.online_rooms ADD COLUMN IF NOT EXISTS revision bigint NOT NULL DEFAULT 0;
COMMIT;
