BEGIN;
-- Discovery invitations must accept the private first/second-night edition.
-- Existing requests and their answers remain unchanged.
ALTER TABLE afterhours.play_requests DROP CONSTRAINT IF EXISTS play_requests_edition_check;
ALTER TABLE afterhours.play_requests ADD CONSTRAINT play_requests_edition_check CHECK (edition IN (1,2,3));
COMMIT;
