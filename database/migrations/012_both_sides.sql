-- Adds the Both Sides game (mode 'bothsides'). Additive: existing rooms, nudges,
-- answers and played-card history are untouched. Both Sides cards reuse
-- afterhours.played_connection_cards, so no new table is needed.
BEGIN;
ALTER TABLE afterhours.online_rooms DROP CONSTRAINT online_rooms_mode_check;
ALTER TABLE afterhours.online_rooms ADD CONSTRAINT online_rooms_mode_check CHECK(mode IN ('truth','never','likely','rather','mix','lies','knowme','together','bothsides'));
ALTER TABLE afterhours.play_requests DROP CONSTRAINT play_requests_mode_check;
ALTER TABLE afterhours.play_requests ADD CONSTRAINT play_requests_mode_check CHECK(mode IN ('truth','never','likely','rather','mix','lies','knowme','together','bothsides'));
COMMIT;
