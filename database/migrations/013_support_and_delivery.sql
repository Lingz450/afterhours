BEGIN;
ALTER TABLE afterhours.mail_outbox ADD COLUMN IF NOT EXISTS provider_id text;
CREATE TABLE IF NOT EXISTS afterhours.support_messages (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),email varchar(254) NOT NULL,
 message varchar(2000) NOT NULL,spam_key text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days',
 resolved_at timestamptz
);
CREATE TABLE IF NOT EXISTS afterhours.deletion_intents (
 token_hash text PRIMARY KEY,profile_id uuid NOT NULL UNIQUE REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 auth_user_id text NOT NULL,expires_at timestamptz NOT NULL DEFAULT now()+interval '15 minutes'
);
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['support_messages','deletion_intents'] LOOP
  EXECUTE format('ALTER TABLE afterhours.%I ENABLE ROW LEVEL SECURITY',t);
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='afterhours_runtime') THEN
   EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON afterhours.%I TO afterhours_runtime',t);
   IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='afterhours' AND tablename=t AND policyname='runtime_server') THEN
    EXECUTE format('CREATE POLICY runtime_server ON afterhours.%I TO afterhours_runtime USING(true) WITH CHECK(true)',t);
   END IF;
  END IF;
 END LOOP;
END $$;
COMMIT;
