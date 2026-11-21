# Afterhours on Neon

Created and verified on 18 November 2026 with the user's explicit choice of a separate project.

- Project: **Afterhours** (`flat-surf-43828380`)
- Branch: **development** (`br-polished-resonance-b9xf2blz`)
- Region: **AWS Frankfurt** (`aws-eu-central-1`)
- Database: `afterhours`; PostgreSQL 18
- [Open the Neon project](https://console.neon.tech/app/projects/flat-surf-43828380)

The checked-in migration has been applied to the development branch. The `main` branch and unrelated application projects are unchanged. `neon-project.json` records non-secret identifiers. Connection credentials live only in git-ignored `.env`.

Account release update: migrations 001–011 are now applied to both development and production. Neon Auth is enabled on each branch. The app uses verified account profiles for every playable room; the older anonymous browser/profile records described below are legacy storage and cannot add a game member. The guest room endpoint returns 410 and anonymous Socket.IO is unmounted. See [ONLINE-SETUP.md](../ONLINE-SETUP.md) for current production configuration and verification.

## Live features

- Profile creation and updates, with name, bio, avatar, and colour.
- Anonymous browser identities authenticated by a random HttpOnly SameSite cookie. Database rows contain only the credential's hash. This is not a registered user account or a cross-device login.
- Played-card history uploads, downloads, duplicate prevention, and explicit reset for the current identity.
- 3,020 seeded cards, including 1,900 adult cards and 1,415 deep/intimacy cards (overlapping groups). The latest 200 are adapted from user-supplied questions, with 40 per prompt kind. Existing IDs and played-card history are preserved.

Migration 008 adds the `spicy` priority flag, constrained to adult After dark cards. The seed synchronizes this flag on system cards. Online After dark draws prioritize unseen flagged cards, independent of Go deeper, then use the remaining eligible catalogue. Chill and Bold cannot draw the flagged pack. Apply the migration and seed before deploying this runtime.

- Private ownership checks for each profile/history request, input validation, SQL parameters, cross-origin write rejection, and no credentials in client bundles.

Saved favourites, custom cards, and game progress remain browser-local. Migration 002 adds production live rooms, members, and messages with private bytea voice data, capability hashes, expiry, and cascade deletion. Production uses branch `br-empty-leaf-b90n9e7k`; runtime requests have a restricted role and the server enforces identity and membership checks. RLS permits only this private server role; it is never exposed to browsers.

The administrative `provision-runtime.mjs` creates a new restricted role and writes its credentials only to an ignored `.env.production.runtime.local`. Run it once, with the intended production branch's `DIRECT_DATABASE_URL`. It refuses implicit credential rotation. Configure only the runtime `DATABASE_URL` and a random `CRON_SECRET` in Vercel. Daily cleanup deletes rooms expired by age or inactivity, with their messages and audio. API access expires immediately even before physical cleanup.

## Commands

```sh
npm run db:migrate
npm run db:seed
```

Migrations use `DIRECT_DATABASE_URL`; application requests use pooled `DATABASE_URL` with TLS verification. The initial migration is versioned in `afterhours.schema_migrations`, and the card seed is idempotent. It inserts new system cards and updates wording/options/fingerprints on existing system IDs when those fields change. It does not update user-owned cards, IDs, category flags, creation dates, or played-card history. Run migrations on this development branch before choosing a branch for deployment.

`npm test` includes Neon integration tests when `/api/health` reports the database is connected. They check profile round-trips, identity isolation, history ownership, field validation, and origin checks. The development branch contains clearly named QA profiles created by those checks.

Row-level security is enabled on application tables with no public browser policies. Production requests use the restricted `afterhours_runtime` role; the server validates account identity and membership. This role has only the Auth user columns needed for verification and ban checks. Administrative direct connections are reserved for migrations. Do not expose either connection through a browser-facing Data API.

Migration 009 adds `player_discovery`, `player_blocks`, and `play_requests`. No existing account is opted in by the migration. All discovery reads and writes require a verified, adult-confirmed identity through the server; browsers receive no direct table access. Pair advisory locks serialize visibility, block, send, and accept operations. A partial unique pair index prevents reciprocal pending requests; retrying acceptance returns the original room. The existing expiration job marks pending requests expired and deletes request records older than seven days. Preferences and blocks persist until changed or the linked profile is deleted.

Migration 011 adds the three connection modes without modifying existing cards, rooms, memberships, or played-card records. `round_secret` stays server-side; snapshots explicitly project safe fields. Reflections are an additional private column on existing answer rows. `played_connection_cards` keeps stable question IDs separately from the original catalogue foreign keys. Its RLS/runtime policy follows the other server-only application tables. New room rosters and request editions preserve the original mix for pre-release clients. The 96 original new questions are versioned server data; do not seed them into the classic `cards` table.
