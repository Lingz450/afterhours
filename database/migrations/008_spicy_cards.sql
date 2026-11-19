BEGIN;
ALTER TABLE afterhours.cards ADD COLUMN IF NOT EXISTS spicy boolean NOT NULL DEFAULT false;
ALTER TABLE afterhours.cards DROP CONSTRAINT IF EXISTS spicy_cards_adults_only;
ALTER TABLE afterhours.cards ADD CONSTRAINT spicy_cards_adults_only
  CHECK (NOT spicy OR (adult AND intensity='afterdark'));
COMMIT;
