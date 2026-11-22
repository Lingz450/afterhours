BEGIN;
ALTER TABLE afterhours.profiles ADD COLUMN IF NOT EXISTS preferences jsonb NOT NULL DEFAULT '{"ceiling":"bold","games":[],"languages":[],"photoVisibility":"everyone","emailAlerts":false}'::jsonb;
ALTER TABLE afterhours.profiles ADD COLUMN IF NOT EXISTS discovery_consent_at timestamptz;
ALTER TABLE afterhours.profiles ADD COLUMN IF NOT EXISTS review_hold boolean NOT NULL DEFAULT false;
ALTER TABLE afterhours.profiles ADD COLUMN IF NOT EXISTS disabled_at timestamptz;
ALTER TABLE afterhours.player_discovery ADD COLUMN IF NOT EXISTS available_until timestamptz;
ALTER TABLE afterhours.player_discovery ADD COLUMN IF NOT EXISTS plan jsonb;
ALTER TABLE afterhours.online_rooms ADD COLUMN IF NOT EXISTS experience_version smallint NOT NULL DEFAULT 2;
ALTER TABLE afterhours.online_rooms ADD COLUMN IF NOT EXISTS night_id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE afterhours.online_rooms ADD COLUMN IF NOT EXISTS extras jsonb NOT NULL DEFAULT '{}';
ALTER TABLE afterhours.play_requests ADD COLUMN IF NOT EXISTS plan jsonb NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS afterhours.pair_cards (
  first_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  second_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  card_id text NOT NULL,
  played_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(first_id,second_id,card_id), CHECK(first_id<second_id)
);
-- Only surviving rooms can reliably identify historical pairs. Individual
-- history is preserved as the fallback preference, never guessed into pairs.
INSERT INTO afterhours.pair_cards(first_id,second_id,card_id,played_at)
SELECT seats.ids[1],seats.ids[2],card,MIN(r.created_at)
FROM afterhours.online_rooms r
JOIN LATERAL(SELECT array_agg(m.profile_id ORDER BY m.profile_id) ids FROM afterhours.online_members m WHERE m.room_id=r.id) seats ON cardinality(seats.ids)=2
CROSS JOIN LATERAL unnest(r.used_cards) card
GROUP BY seats.ids[1],seats.ids[2],card ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS afterhours.nights (
  id uuid PRIMARY KEY,
  first_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  second_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  plan jsonb NOT NULL,
  recap jsonb NOT NULL DEFAULT '{}',
  finished_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '7 days',
  CHECK(first_id<second_id)
);
CREATE TABLE IF NOT EXISTS afterhours.regular_choices (
  night_id uuid NOT NULL REFERENCES afterhours.nights(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  yes boolean NOT NULL,
  PRIMARY KEY(night_id,profile_id)
);
CREATE TABLE IF NOT EXISTS afterhours.regulars (
  first_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  second_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  plan jsonb NOT NULL,
  recap jsonb NOT NULL DEFAULT '{}',
  last_played_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  daily_first boolean NOT NULL DEFAULT false,
  daily_second boolean NOT NULL DEFAULT false,
  PRIMARY KEY(first_id,second_id), CHECK(first_id<second_id)
);
CREATE TABLE IF NOT EXISTS afterhours.scheduled_nights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  title varchar(100) NOT NULL,
  plan jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','accepted','declined','cancelled')),
  room_id uuid REFERENCES afterhours.online_rooms(id) ON DELETE SET NULL,
  remind_sender boolean NOT NULL DEFAULT false,
  remind_recipient boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), CHECK(sender_id<>recipient_id)
);
CREATE TABLE IF NOT EXISTS afterhours.daily_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  second_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  day date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  prompt jsonb NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now()+interval '48 hours',
  UNIQUE(first_id,second_id,day), CHECK(first_id<second_id)
);
CREATE TABLE IF NOT EXISTS afterhours.daily_answers (
  card_id uuid NOT NULL REFERENCES afterhours.daily_cards(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  answer jsonb NOT NULL,
  PRIMARY KEY(card_id,profile_id)
);
CREATE TABLE IF NOT EXISTS afterhours.daily_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id uuid NOT NULL REFERENCES afterhours.daily_cards(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  client_id uuid NOT NULL,
  body varchar(800) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(card_id,author_id,client_id)
);
CREATE TABLE IF NOT EXISTS afterhours.safety_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid REFERENCES afterhours.profiles(id) ON DELETE SET NULL,
  target_id uuid REFERENCES afterhours.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK(reason IN('harassment','photo','underage','spam','other')),
  note varchar(1000) NOT NULL DEFAULT '',
  evidence jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL DEFAULT 'open' CHECK(status IN('open','dismissed','restricted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT now()+interval '90 days'
);
CREATE TABLE IF NOT EXISTS afterhours.product_events (
  event_key text PRIMARY KEY,
  event text NOT NULL,
  cohort_key uuid,
  night_key uuid,
  properties jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_events_cohort ON afterhours.product_events(cohort_key,created_at);
CREATE TABLE IF NOT EXISTS afterhours.cohort_keys (
  profile_id uuid PRIMARY KEY REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  key uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL DEFAULT now()+interval '30 days'
);
CREATE TABLE IF NOT EXISTS afterhours.event_totals (
  day date NOT NULL, event text NOT NULL, count bigint NOT NULL DEFAULT 0,
  PRIMARY KEY(day,event)
);
CREATE TABLE IF NOT EXISTS afterhours.mail_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_id uuid REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  peer_id uuid REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN('nudge','reminder','daily','report')),
  source_key text NOT NULL UNIQUE,
  due_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK(status IN('pending','sent','cancelled')),
  sent_at timestamptz,
  attempts smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS afterhours.mail_preferences (
  profile_id uuid PRIMARY KEY REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  unsubscribe_hash text NOT NULL UNIQUE,
  enabled boolean NOT NULL DEFAULT false
);
DO $$ DECLARE t text; BEGIN
  FOREACH t IN ARRAY ARRAY['pair_cards','nights','regular_choices','regulars','scheduled_nights','daily_cards','daily_answers','daily_messages','safety_reports','product_events','cohort_keys','event_totals','mail_outbox','mail_preferences'] LOOP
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
