BEGIN;
ALTER TABLE afterhours.support_messages
 -- Existing messages stay in their original queue; do not mail old submissions.
 ADD COLUMN IF NOT EXISTS mail_attempts integer NOT NULL DEFAULT 5,
 ADD COLUMN IF NOT EXISTS mail_attempted_at timestamptz,
 ADD COLUMN IF NOT EXISTS mail_sent_at timestamptz,
 ADD COLUMN IF NOT EXISTS mail_provider_id text;
ALTER TABLE afterhours.support_messages ALTER COLUMN mail_attempts SET DEFAULT 0;
COMMIT;
