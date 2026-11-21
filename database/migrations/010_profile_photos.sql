BEGIN;
ALTER TABLE afterhours.profiles ADD COLUMN IF NOT EXISTS photo text
  CHECK (photo IS NULL OR (length(photo) <= 90000 AND photo LIKE 'data:image/jpeg;base64,%'));
COMMIT;
