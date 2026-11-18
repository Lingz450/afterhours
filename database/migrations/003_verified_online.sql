BEGIN;
ALTER TABLE afterhours.profiles ADD COLUMN IF NOT EXISTS adult_confirmed_at timestamptz;
CREATE TABLE IF NOT EXISTS afterhours.online_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_profile_id uuid NOT NULL REFERENCES afterhours.profiles(id),
  invite_hash text NOT NULL,
  mode text NOT NULL CHECK(mode IN ('truth','never','likely','rather','mix')),
  intensity text NOT NULL CHECK(intensity IN ('chill','bold','afterdark')),
  deep boolean NOT NULL DEFAULT false,
  max_rounds smallint NOT NULL CHECK(max_rounds IN (8,16,24)),
  status text NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','playing','finished','closed')),
  round_number integer NOT NULL DEFAULT 0,
  turn_index integer NOT NULL DEFAULT 0,
  current_game text,
  current_card jsonb,
  used_cards text[] NOT NULL DEFAULT '{}',
  exhausted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  touched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '4 hours'
);
CREATE TABLE IF NOT EXISTS afterhours.online_members (
  room_id uuid NOT NULL REFERENCES afterhours.online_rooms(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id),
  seat smallint NOT NULL,
  active boolean NOT NULL DEFAULT true,
  joined_at timestamptz NOT NULL DEFAULT now(),
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(room_id,profile_id),
  UNIQUE(room_id,seat)
);
CREATE TABLE IF NOT EXISTS afterhours.online_answers (
  room_id uuid NOT NULL REFERENCES afterhours.online_rooms(id) ON DELETE CASCADE,
  round_number integer NOT NULL,
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id),
  answer jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(room_id,round_number,profile_id)
);
CREATE TABLE IF NOT EXISTS afterhours.online_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES afterhours.online_rooms(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES afterhours.profiles(id),
  client_message_id uuid NOT NULL,
  metadata jsonb NOT NULL,
  audio bytea,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(room_id,author_id,client_message_id)
);
CREATE INDEX IF NOT EXISTS online_room_expiry ON afterhours.online_rooms(expires_at);
CREATE INDEX IF NOT EXISTS online_members_account ON afterhours.online_members(profile_id,room_id);
CREATE INDEX IF NOT EXISTS online_chat_order ON afterhours.online_messages(room_id,created_at,id);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['online_rooms','online_members','online_answers','online_messages'] LOOP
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
