BEGIN;
DO $$
BEGIN
  IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='afterhours_runtime') AND to_regclass('neon_auth."user"') IS NOT NULL THEN
    GRANT USAGE ON SCHEMA neon_auth TO afterhours_runtime;
    GRANT SELECT(id,name,email,"emailVerified",banned,"banExpires") ON neon_auth."user" TO afterhours_runtime;
  END IF;
END $$;
COMMIT;
