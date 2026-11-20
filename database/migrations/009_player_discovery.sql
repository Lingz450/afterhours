BEGIN;
CREATE TABLE IF NOT EXISTS afterhours.player_discovery (
  profile_id uuid PRIMARY KEY REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  discoverable boolean NOT NULL DEFAULT false,
  seen_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS afterhours.player_blocks (
  blocker_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(blocker_id,blocked_id),
  CHECK(blocker_id<>blocked_id)
);
CREATE INDEX IF NOT EXISTS player_blocks_reverse ON afterhours.player_blocks(blocked_id,blocker_id);
CREATE TABLE IF NOT EXISTS afterhours.play_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK(mode IN ('truth','never','likely','rather','mix')),
  intensity text NOT NULL CHECK(intensity IN ('chill','bold','afterdark')),
  deep boolean NOT NULL DEFAULT false,
  max_rounds smallint NOT NULL CHECK(max_rounds IN (8,16,24)),
  status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','cancelled','expired')),
  room_id uuid REFERENCES afterhours.online_rooms(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  responded_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
  CHECK(sender_id<>recipient_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_play_request_per_pair
  ON afterhours.play_requests(least(sender_id,recipient_id),greatest(sender_id,recipient_id)) WHERE status='pending';
CREATE INDEX IF NOT EXISTS play_request_inbox ON afterhours.play_requests(recipient_id,created_at DESC);
CREATE INDEX IF NOT EXISTS play_request_outbox ON afterhours.play_requests(sender_id,created_at DESC);
CREATE INDEX IF NOT EXISTS play_request_expiry ON afterhours.play_requests(expires_at);
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['player_discovery','player_blocks','play_requests'] LOOP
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
