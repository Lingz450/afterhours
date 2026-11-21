BEGIN;
ALTER TABLE afterhours.online_rooms DROP CONSTRAINT online_rooms_mode_check;
ALTER TABLE afterhours.online_rooms ADD CONSTRAINT online_rooms_mode_check CHECK(mode IN ('truth','never','likely','rather','mix','lies','knowme','together'));
ALTER TABLE afterhours.play_requests DROP CONSTRAINT play_requests_mode_check;
ALTER TABLE afterhours.play_requests ADD CONSTRAINT play_requests_mode_check CHECK(mode IN ('truth','never','likely','rather','mix','lies','knowme','together'));
ALTER TABLE afterhours.online_rooms ADD COLUMN IF NOT EXISTS round_secret jsonb;
ALTER TABLE afterhours.online_rooms ADD COLUMN IF NOT EXISTS game_roster text[];
ALTER TABLE afterhours.online_answers ADD COLUMN IF NOT EXISTS reflection jsonb;
ALTER TABLE afterhours.play_requests ADD COLUMN IF NOT EXISTS edition smallint NOT NULL DEFAULT 1 CHECK(edition IN (1,2));
CREATE TABLE IF NOT EXISTS afterhours.played_connection_cards (
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  card_id text NOT NULL,
  played_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(profile_id,card_id)
);
ALTER TABLE afterhours.played_connection_cards ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='afterhours_runtime') THEN
    GRANT SELECT,INSERT,UPDATE,DELETE ON afterhours.played_connection_cards TO afterhours_runtime;
    IF NOT EXISTS(SELECT 1 FROM pg_policies WHERE schemaname='afterhours' AND tablename='played_connection_cards' AND policyname='runtime_server') THEN
      CREATE POLICY runtime_server ON afterhours.played_connection_cards TO afterhours_runtime USING(true) WITH CHECK(true);
    END IF;
  END IF;
END $$;
COMMIT;
