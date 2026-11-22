# Account rooms — operations and testing

The production address is https://afterhours.casa. Development uses Neon branch `br-polished-resonance-b9xf2blz`; production is the separate `br-empty-leaf-b90n9e7k` branch. The earlier Vercel address is https://afterhours-five-rose.vercel.app. Historical release notes below record the original private-test rollout.

## Custom-domain production launch — 19 November 2026

- Vercel owns and serves `afterhours.casa`; `www.afterhours.casa` permanently redirects to the apex. HTTPS and public DNS were verified.
- Production Auth trusts `https://afterhours.casa` and the earlier production alias. Localhost stays disabled; verification codes remain required and password resets revoke sessions.
- Resend has verified the sending domain through DKIM and its sending CNAME records. DMARC is published in monitoring mode (`p=none`). Neon uses `smtp.resend.com:465`, sender `Afterhours <noreply@afterhours.casa>`, and a sending-only credential restricted to this domain. The credential is stored in Neon, not in source or browser bundles.
- The first email credential was replaced after a browser response exposed it; the superseded credential was revoked. The replacement retains the same domain-only sending scope.
- The private GitHub repository is connected to the existing Vercel project with `main` as production. Existing production environment variables and the restricted database role are preserved. Preview environments must not inherit production database credentials.
- Standard Vercel Authentication protects preview and generated deployment URLs; production domain aliases remain public.
- Security headers disallow framing, objects, external scripts and connections, and insecure production resources. Inline styles remain permitted for Motion and component styling; same-origin and blob audio remain available for voice notes. Malformed JSON and oversized API requests return generic JSON errors without stack traces.
- Vite emits small font subsets as same-origin files instead of data URLs. Before Neon Auth loads, Zod is configured with `jitless: true` so its capability probe never attempts eval. The CSP remains strict; no eval or data-font exception is required. A built-app audit under the production headers passed at 320, 390, 768, and 1440px with no CSP violations, JavaScript errors, or horizontal overflow.
- `tests/production-csp.spec.ts` serves the actual build with the Vercel headers and isolated anonymous session responses at phone and desktop widths. CI builds with a public placeholder Auth URL so the Auth bundle is exercised without credentials, then rejects CSP violations, browser errors, or overflow. This test does not connect to a database or send emails.
- Read-only database checks verified migrations 001–008 at launch, 3,020 system cards, application-table RLS, and the runtime role's lack of superuser, database-creation, role-creation, and RLS-bypass privileges. No production users, rooms, or histories were created or changed for QA.
- Local verification covered 41 existing non-fixture tests, the new malformed/oversized-request regression, all four private account integration tests, and the resumable 5 MB voice transport test. Production dependencies reported zero known vulnerabilities. Private fixture runs use the ignored fixture file in the previous development checkout; never point those tests at production.
- A test email sent through Neon's custom SMTP provider reached the owner's Gmail Inbox. Resend reported Delivered; Gmail showed `rsend.afterhours.casa` as mailed-by, `afterhours.casa` as signed-by, and TLS transport. This verifies this test's delivery, not every future recipient or the full signup/password-reset flow.

Check the live custom domain after each release: HTTP redirects to HTTPS, the www redirect preserves invitation queries, health and card counts return successfully, account routes require authentication, cross-origin writes fail, and cleanup rejects requests without its secret. Test landing/account/settings layouts and check console/CSP errors. A complete signup, password reset, and session between two owned production accounts require separate acceptance; development fixtures do not prove them. Physical iPhone/Android microphone checks remain a manual acceptance item.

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
- Find players is an automatic directory for signed-in verified adult-confirmed accounts. It shares profile names, avatars, bios, and coarse presence; account emails stay private. Nudges require explicit acceptance before creating a private two-account table. Blocking prevents discovery, nudges, and room access in both directions. Email verification does not provide human identity or age verification. Chat is not end-to-end encrypted.
- Every main play/profile entry now requires an account. The former shared-phone nickname setup and resume are retired. Legacy HTTP rooms return 410 and the anonymous Socket.IO server is no longer mounted. A name field cannot add a person; each existing verified account must join its own seat through the invitation.

## Verification completed

Rooms now take two to eight joined accounts: at least two are needed to start, and a ninth active member is rejected under the room's transaction lock. Migration 016 (`online_members.joined_round`) lets people join a running game and play from the next card; apply it before relying on mid-game joining. Mobile presence expiration only changes the Connected/Away label; it no longer disables Start together. Most Likely To also supports two accounts and appears in the mixed rotation. The private integration regression expires only its development guest's heartbeat, checks that a solo host cannot start, checks that a third account can join with the invitation (and hand its seat back), and starts with two members.

After the Code Slots and room-screen update, all 41 local tests passed with the private fixtures enabled. This includes rejecting invented player data and the retired guest endpoint, authenticated profile persistence, two-browser answers, text, voice playback, account/settings layouts at phone and tablet sizes, and isolated verification/recovery UI flows with mocked auth responses.

Development and production migrations 001–011 are applied, and the production runtime role's Auth grants were checked without reading user data. The prior 37-test suite passed with private account fixtures enabled before the nickname flow was retired. Current tests replace those historical shared-phone UI flows with account-only entry and legacy-route rejection checks. Private integrations cover signed-in browsers sharing choices, reconnecting, exchanging text, playing recorded voice, and persisting profile edits. A separate API exercise covered all four games, invalid JWTs/invites, non-host controls, hidden picks, no-repeat draws, stale rounds, private voice, and closed-room denial.

Sign-in, setup, and waiting screens were audited at 320, 390, 768 and 1440px with no JavaScript errors, horizontal overflow, or serious/critical axe WCAG A/AA findings. The account UI tests additionally exercise signup validation, password visibility, keyboard mode switching, recovery navigation, and reduced-motion flame behavior. Browser audio tests use a fake microphone. Physical phones and real inbox delivery remain unverified.

Fixtures live in ignored `.env.online-fixtures.local`, or the ignored path given by `AFTERHOURS_ONLINE_FIXTURES`. They use reserved `@example.invalid` addresses and a development-only verification seed. The application contains no test verification bypass. Normal CI skips the private account integration tests when fixtures are absent. Never copy fixtures to production or commit their credentials.

## Production release — 18 November 2026

Production Auth was enabled through the user's normal Chrome. Required email verification uses verification codes, password resets revoke sessions, and the exact trusted origin is `https://afterhours-five-rose.vercel.app`. Localhost is disabled for this production Auth branch. The shared sender remains `auth@mail.myneon.app`, as selected for private testing.

Vercel has production `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`, `VITE_NEON_AUTH_URL`, restricted `DATABASE_URL`, and `CRON_SECRET`. The administrative connection is not deployed. Production JWT discovery, the same-origin session proxy, and database health were checked. An unknown account's sign-in returned 401; an anonymous account-room request returned 401; the retired guest endpoint returned 410.

Deployment `dpl_94HS33xwmdjSn33ZbtNqLDjbLxvH` is Ready, serves the public alias, and runs its API in Frankfurt. PR and merged-main GitHub checks passed. All 17 live account/landing/settings/responsive/unauthenticated-access checks passed. The live account screen and new entry flow were also observed in the user's normal Chrome. No QA Auth users were seeded in production.

Before broad release, connect a custom email sender and check signup, actual code delivery, recovery, and an invitation between two owned accounts on the public URL. These inbox-dependent checks remain outstanding; current access is a private test. Preview deployments should continue using separate development configuration and exact trusted origins. The private Git integration still needs repository access before automatic deployments work.

## Voice upload deployment

Apply migration 007 before deploying this release. It creates the private upload and chunk tables and grants the restricted runtime role the required operations. Completed uploads delete temporary parts in the same transaction as the new message. Incomplete uploads become inaccessible after ten minutes of inactivity; the daily cleanup removes expired parts through cascade deletion. Uploads are limited to one pending recording per author/room, 20 chunks, 512 KB per chunk, 10 MB total, and 60 seconds.

Reply and mention metadata lives in existing message JSON. The server resolves quoted messages within the authenticated room and snapshots canonical authorship. Mention IDs must belong to current room members, including a member whose mobile presence is temporarily Away.

### Player discovery release — 20 November 2026

Migration 009 adds server-only discovery preferences, directional blocks, and expiring play requests, with RLS and restricted runtime grants. All eligible profiles are listed, including profiles without a presence row; old opt-out preferences no longer hide players or cancel nudges. Offline requests are in-app only, expire after 24 hours, and show the proposed game and mood before acceptance. Sender/recipient authorization, bidirectional blocking, duplicate request prevention, pair and inbox limits, and concurrent acceptance are enforced by the API. New discovery tests use only reserved development accounts; responsive and accessibility tests intercept isolated UI fixtures. No production users or histories are created for this release's QA.

### Visitor analytics — 20 November 2026

Vercel Web Analytics is enabled on the existing Hobby project. The production frontend loads the official React package once with a `beforeSend` filter that reduces URLs to the origin and root path and rejects custom events. No room IDs, invitation tokens, URL parameters, fragments, account IDs, or chat/game data are added to analytics. Local development does not mount the component. Existing same-origin CSP rules cover the script and intake endpoints. Referrer-Policy is no-referrer so outgoing requests do not carry private room URLs in headers.

To check traffic, open https://vercel.com/jesselingard990-2736s-projects/afterhours/analytics, choose Production, and choose a date range. Visitors is a browser-based estimate and Page Views includes repeat views. Collection begins with this release; past untracked visits are unavailable. No paid upgrade or custom-event feature was enabled.

### Three new connection games — 21 November 2026

Migration 011 extends the online-room and nudge mode constraints, adds a server-only round secret, private reflection storage, per-room game rosters, request editions, and `played_connection_cards` with RLS/runtime grants. Apply it before the new runtime. No seed or history reset is needed. Room snapshots never return the round secret or composition fingerprint. The lie index is returned only after the other player guesses/passes. Written reflections are returned only to their author until both people have shared or passed.

Existing rooms and old clients retain four-game mixes. New setup and nudge clients use edition 2 and a seven-game roster. Online requests advertise X-Afterhours-Edition: 2; older tabs are asked to reload before accepting a new-format nudge or entering a new game, while classic rooms remain accessible. A mix skips depleted new question decks. The historical nickname/local-game engine remains retired; all new mechanics use authenticated server-owned rooms. Tests use only reserved development accounts and restore new-game history afterwards.

### Profile photos

Apply `010_profile_photos.sql` with `npm run db:migrate` before deploying the profile-photo API. It adds an optional bounded photo column; existing avatars remain intact. Uploads accept JPG, PNG and WebP up to 10 MB in the browser, crop to a 256px square, and re-encode as JPEG. The account endpoint validates JPEG bytes, dimensions and a 64 KiB size limit and uses the authenticated account ID for writes. External photo URLs and SVG are rejected. The column uses existing profile table runtime grants and RLS. No external object store or additional credentials are required. Directory, nudge and room responses include the compact image. Original uploads and their metadata are not retained. Live persistence requires development Neon credentials; isolated UI tests do not establish database readiness.
