BEGIN;
-- Rooms hold two to eight players. Someone who joins while a game is running
-- watches the round on the table and plays from the next one; this records which
-- round was on the table when they sat down (0 for anyone who joined in the lounge).
-- Additive only: existing rooms, members, answers and history are unchanged.
ALTER TABLE afterhours.online_members ADD COLUMN IF NOT EXISTS joined_round integer NOT NULL DEFAULT 0;
COMMIT;
