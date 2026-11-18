# Account rooms — development handoff

The `feature/verified-online` branch implements account rooms and the redesigned account screens and flame cards. The public Vercel site is still on the previously merged release. Development uses Neon branch `br-polished-resonance-b9xf2blz`; production is the separate `br-empty-leaf-b90n9e7k` branch.

## Local configuration

Copy `.env.example` to ignored `.env`. Supply the intended branch's pooled runtime and direct migration connections. Enable managed Neon Auth on **that same branch**, with email/password sign-in, required email verification, and the email OTP verification/reset plugin.

Set `NEON_AUTH_BASE_URL` to that branch's Auth URL and `VITE_NEON_AUTH_URL` to the same public URL. The latter enables the browser client; requests go through the same-origin `/api/auth` proxy. Generate a random secret of at least 32 bytes for `NEON_AUTH_COOKIE_SECRET`; keep it server-only. The SDK proxy issues HttpOnly session cookies. Never prefix database credentials or the cookie secret with `VITE_`.

Add the exact frontend origins to Neon's trusted origins. Development currently permits `http://127.0.0.1:5173`, `http://localhost:5173`, `http://127.0.0.1:5174`, and `http://localhost:5174`.

Run `npm run db:migrate` and `npm run db:seed`. Migrations 003–006 add account room state, answers, private messages, typing, response revisions, and the runtime role's narrowly scoped Auth user read access. Run migration 006 after Auth exists so the runtime grant can be applied. Schema migrations and provisioning use the administrative direct connection; deployed requests use the restricted runtime role.

## Behavior and boundaries

- First entry requires a verified email account, adult confirmation, and a private invitation. Members have separate sessions and server-owned identities. No bots or fake people are inserted.
- The server validates JWT signatures, issuer, audience, expiry, verified email, and account bans. JWTs are short-lived; existing JWTs are not immediately revoked by signing out. A verified email proves ownership of that mailbox, not human identity or age.
- Picks are immutable after submission and concealed from other members until reveal. The server draws cards, records no-repeat history, enforces turns, and rejects stale round updates. A response revision prevents older polls from overwriting newer room state.
- Message and voice authorship comes from the authenticated account. Audio downloads require active membership. Retried sends are deduplicated. Private rooms expire after four hours or 30 minutes without activity; the existing authenticated cleanup cron deletes expired rows.
- Only room members are listed. Account emails stay private. There is no public directory, public matchmaking, identity verification, or end-to-end encryption.
- Every main play/profile entry now requires an account. The former shared-phone nickname setup and resume are retired. Legacy HTTP rooms return 410 and the anonymous Socket.IO server is no longer mounted. A name field cannot add a person; each existing verified account must join its own seat through the invitation.

## Verification completed

After retiring nickname entry, all 34 current local tests passed with the private fixtures enabled. This includes rejecting invented player data and the retired guest endpoint, authenticated profile persistence, two-browser answers, text, voice playback, and account/settings layouts at phone and tablet sizes.

Development migrations 001–006 are applied. The prior 37-test suite passed with private account fixtures enabled before the nickname flow was retired. Current tests replace those historical shared-phone UI flows with account-only entry and legacy-route rejection checks. Private integrations cover signed-in browsers sharing choices, reconnecting, exchanging text, playing recorded voice, and persisting profile edits. A separate API exercise covered all four games, invalid JWTs/invites, non-host controls, hidden picks, no-repeat draws, stale rounds, private voice, and closed-room denial.

Sign-in, setup, and waiting screens were audited at 320, 390, 768 and 1440px with no JavaScript errors, horizontal overflow, or serious/critical axe WCAG A/AA findings. The account UI tests additionally exercise signup validation, password visibility, keyboard mode switching, recovery navigation, and reduced-motion flame behavior. Browser audio tests use a fake microphone. Physical phones and real inbox delivery remain unverified.

Fixtures live in ignored `.env.online-fixtures.local`, or the ignored path given by `AFTERHOURS_ONLINE_FIXTURES`. They use reserved `@example.invalid` addresses and a development-only verification seed. The application contains no test verification bypass. Normal CI skips the two private account integration tests when fixtures are absent. Never copy fixtures to production or commit their credentials.

## Before production activation

1. Restore access to Neon management, enable Auth on the production branch, and configure required email verification and exact production origins.
2. Use the shared Neon sender only for the user-approved private test. Connect a production email sender before broad release; verify signup, verification-code delivery, recovery, and sign-in using an owned inbox.
3. Apply migrations 003–006 on the production branch with the direct connection. Verify runtime grants and isolation; keep the administrative connection out of Vercel.
4. Configure production `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `VITE_NEON_AUTH_URL`, restricted `DATABASE_URL`, and `CRON_SECRET`. Preview deployments must use separate development configuration and exact trusted origins.
5. Merge only after production is ready, then deploy the merged commit through the authenticated Vercel CLI. The private Git integration still needs repository access for automatic deployment.
6. Smoke-test verified sign-in and an actual invitation between two accounts on the public URL. Do not describe the remote feature as released before these checks pass.

Neon management's saved login expired during setup. The user reported reconnecting, but management tools have not become available in this session. Local implementation and development verification do not depend on that management connection.
