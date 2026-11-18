-- Afterhours: proposed initial schema. Apply on an isolated development branch.
-- Database credentials belong to the Node server, never to a VITE_ variable.
BEGIN;
CREATE SCHEMA IF NOT EXISTS afterhours;

CREATE TABLE IF NOT EXISTS afterhours.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id text UNIQUE,
  display_name varchar(20) NOT NULL CHECK (length(trim(display_name)) > 0),
  bio varchar(120) NOT NULL DEFAULT '',
  avatar smallint NOT NULL DEFAULT 0 CHECK (avatar BETWEEN 0 AND 5),
  color smallint NOT NULL DEFAULT 0 CHECK (color BETWEEN 0 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS afterhours.profile_credentials (
  token_hash text PRIMARY KEY,
  profile_id uuid NOT NULL UNIQUE REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS afterhours.cards (
  id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('truth','dare','never','likely','rather')),
  intensity text NOT NULL CHECK (intensity IN ('chill','bold','afterdark')),
  prompt text NOT NULL CHECK (length(prompt) BETWEEN 1 AND 500),
  option_a varchar(240),
  option_b varchar(240),
  deep boolean NOT NULL DEFAULT false,
  adult boolean NOT NULL DEFAULT false,
  owner_profile_id uuid REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  content_fingerprint text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((kind = 'rather' AND option_a IS NOT NULL AND option_b IS NOT NULL) OR (kind <> 'rather' AND option_a IS NULL AND option_b IS NULL))
);
CREATE INDEX IF NOT EXISTS cards_deck_filter ON afterhours.cards(kind, intensity, deep, adult);
CREATE UNIQUE INDEX IF NOT EXISTS public_card_unique_text ON afterhours.cards(content_fingerprint) WHERE owner_profile_id IS NULL;

CREATE TABLE IF NOT EXISTS afterhours.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_profile_id uuid REFERENCES afterhours.profiles(id),
  invite_token_hash text NOT NULL UNIQUE,
  host_token_hash text NOT NULL,
  intensity text NOT NULL CHECK (intensity IN ('chill','bold','afterdark')),
  mode text NOT NULL CHECK (mode IN ('mix','truth','never','likely','rather')),
  max_rounds smallint NOT NULL CHECK (max_rounds IN (8,16,24)),
  public_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','finished','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours'
);

CREATE TABLE IF NOT EXISTS afterhours.room_members (
  room_id uuid NOT NULL REFERENCES afterhours.rooms(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'guest' CHECK (role IN ('host','guest')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz,
  PRIMARY KEY (room_id, profile_id)
);
CREATE INDEX IF NOT EXISTS active_room_members ON afterhours.room_members(profile_id, room_id) WHERE left_at IS NULL;

CREATE TABLE IF NOT EXISTS afterhours.played_cards (
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  card_id text NOT NULL REFERENCES afterhours.cards(id) ON DELETE CASCADE,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, card_id)
);

CREATE TABLE IF NOT EXISTS afterhours.saved_cards (
  profile_id uuid NOT NULL REFERENCES afterhours.profiles(id) ON DELETE CASCADE,
  card_id text NOT NULL REFERENCES afterhours.cards(id) ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, card_id)
);

CREATE TABLE IF NOT EXISTS afterhours.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES afterhours.rooms(id) ON DELETE CASCADE,
  author_profile_id uuid NOT NULL REFERENCES afterhours.profiles(id),
  client_message_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('text','voice')),
  body varchar(1000),
  voice_object_key text,
  voice_mime varchar(80),
  voice_duration_seconds numeric(5,2),
  voice_size_bytes integer,
  round_number smallint NOT NULL CHECK (round_number BETWEEN 1 AND 24),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '24 hours',
  UNIQUE (room_id, author_profile_id, client_message_id),
  CHECK (
    (kind = 'text' AND length(trim(body)) > 0 AND voice_object_key IS NULL) OR
    (kind = 'voice' AND body IS NULL AND voice_object_key IS NOT NULL AND voice_duration_seconds > 0 AND voice_duration_seconds <= 60 AND voice_size_bytes BETWEEN 1 AND 2097152)
  )
);
CREATE INDEX IF NOT EXISTS messages_room_page ON afterhours.messages(room_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS expired_messages_cleanup ON afterhours.messages(expires_at);
CREATE INDEX IF NOT EXISTS expired_rooms_cleanup ON afterhours.rooms(expires_at);

-- No browser/public policies: access is through authenticated, authorized server handlers.
ALTER TABLE afterhours.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.profile_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.played_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.saved_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.messages ENABLE ROW LEVEL SECURITY;
COMMIT;
