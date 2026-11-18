BEGIN;
CREATE TABLE afterhours.live_rooms (
 id uuid PRIMARY KEY,
 host_hash text NOT NULL,
 creator_hash text NOT NULL,
 state jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 touched_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now() + interval '4 hours'
);
CREATE INDEX ON afterhours.live_rooms(expires_at);
CREATE TABLE afterhours.live_members (
 room_id uuid NOT NULL REFERENCES afterhours.live_rooms ON DELETE CASCADE,
 client_id uuid NOT NULL,
 secret_hash text NOT NULL,
 profile jsonb NOT NULL,
 seen_at timestamptz NOT NULL DEFAULT now(),
 typing_at timestamptz,
 last_sent_at timestamptz,
 PRIMARY KEY(room_id,client_id)
);
CREATE TABLE afterhours.live_messages (
 id uuid PRIMARY KEY,
 room_id uuid NOT NULL REFERENCES afterhours.live_rooms ON DELETE CASCADE,
 author_id uuid NOT NULL,
 client_message_id uuid NOT NULL,
 metadata jsonb NOT NULL,
 audio bytea,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(room_id,author_id,client_message_id)
);
CREATE INDEX ON afterhours.live_messages(room_id,created_at);
ALTER TABLE afterhours.live_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.live_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE afterhours.live_messages ENABLE ROW LEVEL SECURITY;
COMMIT;
