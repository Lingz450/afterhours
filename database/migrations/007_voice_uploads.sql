BEGIN;
CREATE TABLE IF NOT EXISTS afterhours.online_voice_uploads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES afterhours.online_rooms(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  client_message_id uuid NOT NULL,
  mime text NOT NULL,
  duration real NOT NULL CHECK (duration > 0 AND duration <= 60),
  size_bytes integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
  total_parts smallint NOT NULL CHECK (total_parts BETWEEN 1 AND 20),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '10 minutes',
  UNIQUE(room_id, author_id, client_message_id)
);
CREATE INDEX IF NOT EXISTS voice_upload_expiry ON afterhours.online_voice_uploads(expires_at);
CREATE TABLE IF NOT EXISTS afterhours.online_voice_parts (
  upload_id uuid NOT NULL REFERENCES afterhours.online_voice_uploads(id) ON DELETE CASCADE,
  part smallint NOT NULL CHECK (part BETWEEN 0 AND 19),
  data bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 524288),
  PRIMARY KEY(upload_id, part)
);
ALTER TABLE afterhours.online_voice_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.online_voice_parts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='afterhours_runtime') THEN
    GRANT SELECT,INSERT,UPDATE,DELETE ON afterhours.online_voice_uploads,afterhours.online_voice_parts TO afterhours_runtime;
    DROP POLICY IF EXISTS runtime_server ON afterhours.online_voice_uploads;
    DROP POLICY IF EXISTS runtime_server ON afterhours.online_voice_parts;
    CREATE POLICY runtime_server ON afterhours.online_voice_uploads TO afterhours_runtime USING (true) WITH CHECK (true);
    CREATE POLICY runtime_server ON afterhours.online_voice_parts TO afterhours_runtime USING (true) WITH CHECK (true);
  END IF;
END $$;
COMMIT;
