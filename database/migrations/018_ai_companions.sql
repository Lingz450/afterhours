BEGIN;
ALTER TABLE afterhours.profiles ADD COLUMN is_companion boolean NOT NULL DEFAULT false;
ALTER TABLE afterhours.profiles ADD COLUMN companion_key text UNIQUE;
ALTER TABLE afterhours.profiles ADD CONSTRAINT profiles_companion_identity CHECK (
  (NOT is_companion AND companion_key IS NULL) OR
  (is_companion AND auth_user_id IS NULL AND companion_key IN ('mara','ellis','tobi','jules','noa'))
);
INSERT INTO afterhours.profiles(id,display_name,bio,avatar,color,adult_confirmed_at,is_companion,companion_key,preferences)
VALUES
 ('ae000000-0000-4000-8000-000000000001','Mara','AI character. Late-night wit, a generous laugh, and a strong opinion about bad playlists.',0,0,now(),true,'mara','{"ceiling":"afterdark","games":[],"languages":["English"],"photoVisibility":"everyone","emailAlerts":false}'),
 ('ae000000-0000-4000-8000-000000000002','Ellis','AI character. Quietly curious. Notices the little things and asks one good follow-up.',1,1,now(),true,'ellis','{"ceiling":"afterdark","games":[],"languages":["English"],"photoVisibility":"everyone","emailAlerts":false}'),
 ('ae000000-0000-4000-8000-000000000003','Tobi','AI character. Lagos energy, unserious commentary, and surprisingly thoughtful answers.',2,2,now(),true,'tobi','{"ceiling":"afterdark","games":[],"languages":["English","Nigerian Pidgin"],"photoVisibility":"everyone","emailAlerts":false}'),
 ('ae000000-0000-4000-8000-000000000004','Jules','AI character. Dry wit, competitive streak, and a very dignified reaction to losing.',3,3,now(),true,'jules','{"ceiling":"afterdark","games":[],"languages":["English"],"photoVisibility":"everyone","emailAlerts":false}'),
 ('ae000000-0000-4000-8000-000000000005','Noa','AI character. A romantic with practical shoes. Here for the small gestures and shared answers.',4,4,now(),true,'noa','{"ceiling":"afterdark","games":[],"languages":["English"],"photoVisibility":"everyone","emailAlerts":false}');

CREATE TABLE afterhours.companion_relationships (
 profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 companion_key text NOT NULL REFERENCES afterhours.profiles(companion_key) ON DELETE CASCADE,
 nights_played integer NOT NULL DEFAULT 0,
 first_met timestamptz NOT NULL DEFAULT now(), last_played timestamptz,
 rapport integer NOT NULL DEFAULT 0 CHECK(rapport BETWEEN 0 AND 100),
 inside_jokes jsonb NOT NULL DEFAULT '[]', nickname varchar(40),
 memory_enabled boolean NOT NULL DEFAULT false,
 share_memories boolean NOT NULL DEFAULT false,
 memory_generation integer NOT NULL DEFAULT 0,
 memory_since timestamptz NOT NULL DEFAULT now(),
 blocked_at timestamptz,
 PRIMARY KEY(profile_id,companion_key)
);
ALTER TABLE afterhours.online_answers ADD COLUMN game_kind text;
CREATE TABLE afterhours.companion_memories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 companion_key text NOT NULL REFERENCES afterhours.profiles(companion_key) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN('fact','preference','story','boundary','inside_joke','game_pattern','emotional_note')),
 content varchar(500) NOT NULL CHECK(length(trim(content))>0),
 importance smallint NOT NULL DEFAULT 1 CHECK(importance BETWEEN 1 AND 5),
 source_room uuid REFERENCES afterhours.online_rooms(id) ON DELETE SET NULL,
 source_round smallint, generation integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), last_used_at timestamptz, deleted_at timestamptz,
 UNIQUE(profile_id,companion_key,content)
);
CREATE INDEX companion_memories_owner ON afterhours.companion_memories(profile_id,companion_key,importance DESC) WHERE deleted_at IS NULL;
CREATE TABLE afterhours.companion_player_model (
 profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 companion_key text NOT NULL REFERENCES afterhours.profiles(companion_key) ON DELETE CASCADE,
 patterns jsonb NOT NULL DEFAULT '{}', generation integer NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(profile_id,companion_key)
);
CREATE TABLE afterhours.companion_actions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 room_id uuid REFERENCES afterhours.online_rooms(id) ON DELETE CASCADE,
 companion_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 night_id uuid, round_number smallint NOT NULL DEFAULT 0,
 kind text NOT NULL, job_key text NOT NULL UNIQUE,
 payload jsonb NOT NULL DEFAULT '{}', due_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','processing','prepared','done','cancelled','failed')),
 attempts smallint NOT NULL DEFAULT 0, lease_until timestamptz, lease_token uuid,
 created_at timestamptz NOT NULL DEFAULT now(), finished_at timestamptz
);
CREATE INDEX companion_actions_due ON afterhours.companion_actions(room_id,due_at) WHERE status IN('pending','prepared');
CREATE TABLE afterhours.companion_usage (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 profile_id uuid REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
 room_id uuid REFERENCES afterhours.online_rooms(id) ON DELETE SET NULL,
 night_id uuid, job_key text NOT NULL UNIQUE,
 model text NOT NULL, purpose text NOT NULL,
 status text NOT NULL DEFAULT 'reserved' CHECK(status IN('reserved','settled','uncertain')),
 input_tokens integer NOT NULL DEFAULT 0, output_tokens integer NOT NULL DEFAULT 0,
 cache_read_tokens integer NOT NULL DEFAULT 0, cache_write_tokens integer NOT NULL DEFAULT 0,
 cost_microusd bigint NOT NULL DEFAULT 0 CHECK(cost_microusd>=0),
 reserved_microusd bigint NOT NULL DEFAULT 0 CHECK(reserved_microusd>=0),
 buckets text[] NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
-- Anonymous accounting survives room/account cleanup so deletion cannot reset
-- the global hard cap. Keys for individual limits are HMACs, never account IDs.
CREATE TABLE afterhours.companion_budget_buckets (
 key text PRIMARY KEY, reserved_microusd bigint NOT NULL DEFAULT 0 CHECK(reserved_microusd>=0),
 spent_microusd bigint NOT NULL DEFAULT 0 CHECK(spent_microusd>=0),
 nights integer NOT NULL DEFAULT 0, expires_at timestamptz NOT NULL
);
CREATE TABLE afterhours.companion_feedback (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 reporter_id uuid REFERENCES afterhours.profiles(id) ON DELETE SET NULL,
 companion_key text NOT NULL REFERENCES afterhours.profiles(companion_key),
 reason varchar(40) NOT NULL, note varchar(1000) NOT NULL DEFAULT '',
 evidence jsonb NOT NULL DEFAULT '[]', status text NOT NULL DEFAULT 'open',
 created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL DEFAULT now()+interval '90 days'
);
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['companion_relationships','companion_memories','companion_player_model','companion_actions','companion_usage','companion_budget_buckets','companion_feedback'] LOOP
  EXECUTE format('ALTER TABLE afterhours.%I ENABLE ROW LEVEL SECURITY',t);
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='afterhours_runtime') THEN
   EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON afterhours.%I TO afterhours_runtime',t);
   EXECUTE format('CREATE POLICY runtime_server ON afterhours.%I TO afterhours_runtime USING(true) WITH CHECK(true)',t);
  END IF;
 END LOOP;
END $$;
COMMIT;
