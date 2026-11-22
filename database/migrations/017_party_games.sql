BEGIN;
-- Four more games: Hot Takes ('takes'), Mind Meld ('meld'), Who Said It? ('whosaid')
-- and Rank It ('rank'). Additive: existing rooms, nudges, answers and card history
-- are untouched; only the list of allowed mode names grows.
ALTER TABLE afterhours.online_rooms DROP CONSTRAINT online_rooms_mode_check;
ALTER TABLE afterhours.online_rooms ADD CONSTRAINT online_rooms_mode_check CHECK(mode IN ('truth','never','likely','rather','mix','lies','knowme','together','bothsides','takes','meld','whosaid','rank'));
ALTER TABLE afterhours.play_requests DROP CONSTRAINT play_requests_mode_check;
ALTER TABLE afterhours.play_requests ADD CONSTRAINT play_requests_mode_check CHECK(mode IN ('truth','never','likely','rather','mix','lies','knowme','together','bothsides','takes','meld','whosaid','rank'));
COMMIT;
