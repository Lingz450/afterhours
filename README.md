# Afterhours

The First Deal / return-play release is documented in [FIRST-AND-SECOND-NIGHT.md](FIRST-AND-SECOND-NIGHT.md), including new room behavior, opt-in discovery, Regulars, Last call, schedules, daily cards, moderation and notification configuration.

[Public site](https://afterhours.casa) · [Private repository](https://github.com/Lingz450/afterhours)

Twelve adult party games, 3,020 cards, private account rooms, shared reveals, profiles, text, and voice notes. The catalogue includes 2,820 original cards and 200 adaptations of material supplied by the user. Built with React, TypeScript, Vite, Motion, Radix, and Neon PostgreSQL/Auth.

The latest wording pass simplifies 867 cards using everyday English. The catalogue size, IDs, heat/deep/adult settings, and played-card history stay intact. [QUESTION-STYLE.md](QUESTION-STYLE.md) sets the writing standard for future cards.

**Production domain:** [afterhours.casa](https://afterhours.casa), with HTTPS and a permanent redirect from `www.afterhours.casa`. The existing production database, verified accounts, rooms, and history are preserved. Neon Auth trusts the custom origin and uses Resend SMTP from `noreply@afterhours.casa`, with a sending-only key restricted to this domain. See [ONLINE-SETUP.md](ONLINE-SETUP.md) for operations and verification limits.

![Actual account screen and flame cards](public/account-preview.png)

## Run locally

Requires Node.js 22.18+. Copy `.env.example` to ignored `.env` and configure the intended development branch. Database connections and the Auth cookie secret are server-only. Only the public Auth URL uses a `VITE_` prefix.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Open **http://127.0.0.1:5173/**. The landing and account UI render without a database; sign-in, rooms, and chat require the configured services. There is no simulated online mode or guest-player fallback. `npm run build` followed by `npm start` serves the production app at **http://127.0.0.1:3000/**. `PORT` and `HOST` configure its listener. `npm run preview` serves frontend assets only.

## AI companions (prepared for rollout)

Five openly fictional adult AI characters can occupy one explicitly chosen seat, with a human host, all twelve games, text conversation, daily cards and planned nights. Memory starts off; players can inspect saved and explicitly shared facts, stop use/save, delete a detail or forget everything. AI characters are excluded from human discovery, nudges, email and human activation cohorts.

This feature is disabled until the additive migration, server-only API key, budget secret and feature flag are configured. Development mocks never substitute silently for a live production character. [COMPANIONS.md](COMPANIONS.md) records safeguards, costs, verification and approval gates; [the implementation plan](docs/companions-plan.md) records the release checklist.

## Registered players only

Every play entry opens the account flow. Human players create an account, verify their email, confirm they are 18+, and save an account profile. The host shares a private invitation; recipients sign in and join themselves. Typing a name cannot create, impersonate, or add a member. Membership uses authenticated account IDs. Only actual members appear in a room. Find players lists real verified adult-confirmed accounts with completed profiles; it never invents a population. Email verification proves mailbox ownership, not human identity or age. Account emails stay private.

The shared-phone nickname setup and resume entry are retired. Legacy `/api/room` requests return 410. Anonymous Socket.IO is no longer mounted in development or production. Old saved sessions cannot resume a nickname game. Historical local-game source and migrations remain without an app entry point.

Rooms take two to eight seats (`src/data/room-limits.json`). Human players require verified accounts; the optional companion feature permits one clearly labelled AI seat. Two is the minimum to start, and anyone with the room's invitation link can join, in the lounge or while a game is running, up to the cap of eight (the room says when it is full). See **Rooms of two to eight** below. The human host can start once at least two players have joined, even if a mobile browser briefly pauses its presence heartbeat; the Away indicator remains truthful and answers still require the correct accounts. Choose Chill, Bold, or After dark; deeper questions; and 8, 16, or 24 rounds. The catalogue contains 1,900 adult cards and 1,415 reflection/intimacy cards (overlapping groups). After dark prioritizes the 200 direct adult cards adapted from the user's supplied lists. These cover explicit sexual topics; they stay out of Chill and Bold. The priority pack works with either Go deeper setting. Existing IDs and history are preserved, and normalized text is unique.

## Four party games

Hot Takes, Mind Meld, Who Said It? and Rank It bring the collection to twelve games. They are written to suit friends, family and workmates as well as couples: every game has Chill cards that are safe at a family dinner or with colleagues, Bold cards for friends, and After dark cards for adults (34, 22 and 20 cards per game, 304 in all, in `server/cards/`).

- **Hot Takes** (2 to 8): a statement; everyone picks Strongly agree, Lean agree, Lean disagree or Strongly disagree. The reveal shows who is on each step and whether the room split.
- **Mind Meld** (2 to 8): one typed word, up to 24 characters. Words match whatever the capitals, plurals or "the"/"a"; the reveal marks the melds. Matches are recorded in the private night statistics.
- **Who Said It?** (3 to 8): everyone writes a line, up to 140 characters. The lines come back shuffled with no writers (ordered by a hash of the room, round and writer, so seat order gives nothing away), and everyone matches each other line to its writer. The reveal shows the writers, who spotted whom and each player's score. Guesses use the same second step as We Belong Together's reflections and are stored in `online_answers.reflection`.
- **Rank It** (2 to 8): four items ranked in secret. The reveal shows the room's order (a Borda count), the player closest to it and the pair who ranked most alike.

Older open tabs send `X-Afterhours-Games: bothsides` and are asked to reload before entering a room that uses these games; new clients send `bothsides,party`. Migration 017 lets the database store the new mode names (`takes`, `meld`, `whosaid`, `rank`). Until it is applied the games are left out of mixes and refused with a plain message. Rules are in `server/party-games.mjs` and tested in `tests/party-rules.spec.ts`; the screens in `tests/party-ui.spec.ts`.

## Rooms of two to eight

Two players is the minimum and eight the cap. The limits live in one place, `src/data/room-limits.json`, used by the server (`server/room-rules.mjs`) and the app. Everything below is checked without a database in `tests/group-rules.spec.ts`, and the screens with mocked rooms in `tests/group-ui.spec.ts`.

- **Joining:** through the room's invitation link, in the lounge (including after **Play again** returns the room to it) and while a game is running. Someone who joins mid-game watches the card on the table and plays from the next one; the server records the round that was on the table in `online_members.joined_round` (migration 016) and counts only people who have joined by the current round when it decides whether everyone has answered. Without that migration the lounge still takes up to eight and a running game answers "join your friend's next room", as before. Blocks are checked against every current member, so a block between the newcomer and any one player stops the join. 18+ verified accounts, the host-only start and next-card controls, room expiry and the stale-client reload guard are unchanged. The invitation preview shows the mood, the number of seats taken and whether the game is under way before anyone signs in.
- **Leaving:** at a table of three or more, leaving gives up the seat so the others are not left waiting. If the host leaves, the next person in seat order becomes host and the same link keeps working. A table of two keeps its seats, so a dropped connection can come straight back.
- **Truth or Dare:** turns rotate through everyone playing. **Never Have I Ever, Would You Rather, Most Likely To:** everyone answers, the reveal lists everyone, and Most Likely To lets you pick anyone at the table.
- **Two Truths and a Lie:** one writer, every other player guesses, and the reveal shows each guesser's result ("2 of 3 spotted the lie"). A guesser who passes does not end the round for the others. **How Well Do You Know Me?:** the subject answers, everyone else guesses, and each match is shown. **We Belong Together:** the reveal groups people by the answer they chose, and reflections are shared by everyone who chose.
- **Both Sides is two players only.** Setup says so, a Both Sides room is full at two, and a mix leaves it out while three or more play (First Deal included).
- **Last call** waits for everyone playing, then reveals every line. Mood changes need a yes from everyone playing. Reactions and "Same" use any other matching answer; "Tell me more" goes to the person the card was about (or to a person you pick).
- **Pair features stay for pairs.** Regulars, "Play again sometime?", Deal again, planned nights and daily cards belong to two people, so they appear only after a two-player night. The host can carry on in the same room with **Play again**. The finish screen is short; two-person connection choices are in **Your people → Recent nights**. Shared pair card history is kept per pair; at a bigger table cards are chosen by what each person has seen on their own.

The 18 November collection added 1,000 fixed cards: 200 each for truth, dare, never, likely, and rather. It includes 750 After dark cards, 250 Bold cards, and 375 opt-in Go deeper cards. Themes include flirting, romantic mishaps, long-distance connection, sexual communication and boundaries, playful choices, and personal reflection. Dares work through voice or text without requiring physical contact, purchases, public posts, or contacting anyone outside the room. Research informed topic coverage; source question lists were not copied or lightly paraphrased.

The server draws cards, records account history, and serializes draws across overlapping rooms. Packs do not silently repeat after exhaustion. Each account submits its own pick; answers stay private until reveal. Truth or Dare follows the current player's turn. Only the host starts and advances rounds. Stale updates are rejected; response revisions prevent older polls from overwriting newer state. Passing has no penalty.

Find players helps people meet a partner without sharing an invitation. All verified adult-confirmed accounts appear automatically, including offline players. The directory shares only your name, avatar, bio, and coarse online/offline status with signed-in verified adult-confirmed players. Search by name or filter online players; offline people remain listed between visits. Propose a game, mood, and round count, then send a nudge. Nudges persist in the app for 24 hours; no email or push notification is sent. Only the recipient can accept or decline, and either party can cancel their own outgoing request. Accepting creates exactly one private two-member room, even on retries, with no invitation token disclosed. Nudges stay one-to-one; the host of that room can later share its link so others can join.

Request limits are one per pair per 24 hours, five pending per sender, ten sent per hour, and twenty pending per recipient. People already playing cannot start another nudge table. Blocking hides both accounts from each other, prevents nudges and room joins, cancels pending requests, and closes shared rooms. The Blocked tab supports unblocking; it does not undo the other person's block. Presence uses foreground heartbeats every 20 seconds and expires after 55 seconds, so status is approximate. Old request records are removed after seven days by the existing cleanup job.

Profiles support names, uploaded photos, six original avatar faces, colours, and bios. In Your online profile, choose Upload a photo to preview and save a JPG, PNG, or WebP up to 10 MB. Photos are centre-cropped to 256 pixels and re-encoded as compact JPEGs without original metadata; Remove photo restores the illustrated avatar. Photos appear in discovery, nudges, room rosters, and chat. Apply migration 010 before deploying photo support. Saved/custom cards remain a browser-local collection; online rooms currently draw the seeded catalogue.

## Chat and voice

Chat docks beside the table on wide screens and becomes a contained sheet on phones and tablets. It supports typing, presence, card replies, delivery acknowledgements, and voice recording with preview, discard, playback, and seeking. The composer grows without native scrollbar controls. Empty conversations stay still.

Recording requires microphone permission and localhost or HTTPS. Notes are capped at 60 seconds and 10 MB. Audio above 2 MB uses resumable 512 KB upload chunks and bounded download chunks, keeping each request and response below hosting limits. Pending chunks expire after inactivity and are removed by cleanup. Upload pause/retry keeps the recording available, and codec-parameter MIME types are normalized. Tracks release on stop, cancel, and unmount. Authenticated authorship and retry IDs prevent impersonation and duplicate sends. Audio downloads require membership and are cached once per connection.

PostgreSQL stores rooms. Active tabs poll about every 1.4 seconds; background tabs every 5 seconds. Each room retains at most 120 messages and 16 MB of audio. Access expires after four hours or 30 minutes without activity. An authenticated daily Vercel cleanup removes expired rows and audio.

**What happens afterhours stays afterhours.** Keep the stories in the room. Ask before sharing. This is a house rule: screenshots are not technically blocked and messages are not end-to-end encrypted.

## Three more ways to play

- **Two Truths and a Lie:** take turns writing two true statements and one lie. Mark the lie privately; the server shuffles the statements. Every other player guesses, and the answer stays secret until all guesses are in or the writer passes; the reveal counts each guess. Writing can be passed too.
- **How Well Do You Know Me?:** the active player chooses an answer about themselves while the other player guesses it. Both choices lock independently and reveal together, with the active person alternating each round.
- **We Belong Together:** both players choose privately. Reveal what matches, then answer a guided follow-up by writing, chat, or voice. Written reflections remain private until both people share or pass. Matches carry no relationship verdict or scientific compatibility score.

The latter two games have 96 original questions across Chill, Bold, and After dark. Go deeper adds an optional follow-up. Used question IDs persist for both accounts in `played_connection_cards`; a depleted individual deck ends explicitly and mixed play moves to another game. Existing 3,020-card catalogue and history remain intact. Two Truths uses players' own statements with optional theme hints.

New clients create eight-game mixes. A stored roster preserves older four-game rooms and old-client requests; old pending nudges retain their original edition. Older open tabs receive a reload message before entering a new-format game; classic rooms continue normally. All three games are available in room setup, private invitations, and nudges. They need verified adult-confirmed accounts: two to eight for Two Truths, How Well Do You Know Me? and We Belong Together.

## Both Sides (game 8)

- **Both Sides (two players only):** each player answers one four-option card twice, privately: once for themselves, once for their partner. The reveal shows each person's view of themselves beside their partner's view of them, then a follow-up to talk about. Matches are conversation starters, not scores or verdicts. Either player can pass; a pass reveals nothing.
- **Catalogue:** 1,100 original cards (400 Chill, 360 Bold, 340 After dark) with stable `bothsides-<heat>-<nnn>` IDs in `server/both-sides-cards.mjs`. Played IDs share `played_connection_cards`, so an account never sees a card twice. Source question lists from TikTok were studied for format only; no wording was copied.
- **Card format:** a stem with `{who}` ("you" or the partner's name, only ever as the object of a verb or preposition) and `{whose}`/`{Whose}`, four pronoun-free options, and a follow-up. The same card reads naturally about either player. `tests/both-sides-rules.spec.ts` enforces this for every card.
- **Privacy:** each answer is stored as one `self:other` string and is never sent to the partner before both have answered or someone passes.
- **Rollout:** apply migration `012_both_sides.sql` before deploying. New clients send `X-Afterhours-Games: bothsides`; older open tabs get the existing "Reload Afterhours" message before entering a room that includes the game. Rooms created earlier keep their stored seven-game roster.

## Design and infrastructure

The editorial landing uses ink, ivory, copper, and locally bundled Manrope and DM Sans. Accent words use upright Manrope with colour and weight for emphasis. Original patterned cards have soft tilt and paper depth. The header uses React Bits Magnet, a Motion underline, and a Radix menu. Nine React Bits components are vendored with licences; seven came from the requested micro-interaction catalogue. The ninth, Sling Button, is the share control (its icon is swapped to lucide, so no new dependency).

Account screens cover sign-in, signup, email verification, password recovery, and profile onboarding. Wide screens pair compact forms with layered card artwork. Phones prioritize the form and password visibility controls. Original SVG flame borders give each deck different geometry and colour: amber, violet, lime, or pink/blue. Edge artwork stays narrow on landscape cards. Slow movement pauses offscreen and stops for reduced motion. Modal openings settle over 680 ms; clipped scroll areas use themed scrollbars and neutral focus.

Verification and password recovery use React Bits Code Slots, adapted for six digits, native one-time-code autofill, whole-code paste, keyboard editing, and the copper palette. Success waits for the auth response; rejected codes drain for retry. Online setup pairs illustrated deck selection with compact mood and round controls. The invitation screen brings the private link, genuine member roster, and readiness into one responsive layout. Empty seats are labeled placeholders, never invented players.

Neon project `Afterhours` (`flat-surf-43828380`) is in AWS Frankfurt. Development uses `br-polished-resonance-b9xf2blz`; production uses `br-empty-leaf-b90n9e7k`. Unrelated projects and original main are unchanged. Migrations 001–011 are applied to both branches. Migration connections are administrative; deployed requests use a restricted runtime role.

The official Neon Auth proxy issues HttpOnly cookies through Express. Account APIs validate signed JWTs and stored verification/ban status. [ONLINE-SETUP.md](ONLINE-SETUP.md) covers configuration, runtime grants, fixtures, and production verification. Production variables are server-only except for the public Auth URL. The private GitHub repository is connected to Vercel with `main` as the production branch; the authenticated CLI remains available for controlled releases and recovery.

## Visitor analytics

Open [Afterhours Analytics](https://vercel.com/jesselingard990-2736s-projects/afterhours/analytics), choose **Production**, and select a date range. **Visitors** estimates unique visitors; **Page Views** counts repeat views too. Countries, referrers, and devices appear below the graph. Collection starts with the 20 November 2026 analytics release; earlier visits cannot be recovered.

The production frontend mounts `@vercel/analytics/react` once beside the app. Local development does not collect traffic. Every page-view URL is reduced to the site origin and `/`; query strings, fragments, paths, private invitations, and room IDs are excluded. Custom events and identity attribution are not used. Referrer-Policy is no-referrer to keep private URLs out of outgoing request headers. Vercel's same-origin script and intake work within the existing CSP; no external script allowance or paid upgrade is needed. Hobby limits apply across the team's projects. Analytics counts browsers approximately, not verified people or registered accounts; daily visitor hashes reset.

## Verification

```sh
npm run lint
npm run build
npm test
npm audit --omit=dev
```

All 41 local checks passed with private development fixtures enabled. The previous account release passed 17 live UI and unauthenticated-access checks. Coverage includes catalogue uniqueness, exhaustion, game rules, account validation, keyboard access, membership, private picks, profile persistence, reconnect, text, recorded voice, responsive layouts, and accessibility. Code Slots tests intercept auth requests to exercise rejection, retry, paste, selection replacement, native input updates, partial-submit prevention, and password reset without sending email. Shared-phone UI checks were replaced when that flow was retired. Production dependencies report zero vulnerabilities. The Impeccable source detector returned no mechanical findings; it is not a universal AI-content classifier.

Private integration checks use ignored `AFTERHOURS_ONLINE_FIXTURES` or `.env.online-fixtures.local`. Reserved test accounts were verified by a development-only seed, without an application bypass, and were not copied to production. CI skips these tests without fixtures. The launch SMTP test reached the owner's Gmail Inbox with the custom sender, domain signature, and TLS confirmed. Full signup/password-reset acceptance, physical mobile devices, and a two-account production session remain separate checks. Browser audio checks use a fake microphone. `AFTERHOURS_TEST_URL` selects an existing server.

[LANDING-RESEARCH.md](LANDING-RESEARCH.md), [DESIGN-AUDIT.md](DESIGN-AUDIT.md), and [RESEARCH.md](RESEARCH.md) record provenance and review limits. Published question lists and commercial card decks were not copied.

The 19 November update adds 200 Nigerian cards, direct replies to text/voice/cards, real-account mentions, and 10 MB voice support. Rules, settings, saved cards, and chat share the landing page's warm ink/cream/copper palette. Apply migration 007 before deployment. See RESEARCH.md for audio compatibility sources, test coverage, and physical-device limits.

## Share a card as an image

Every room screen has a **Share this card** control (React Bits Sling Button: pull back and release, tap, or press Enter). It draws the card on a canvas in the browser, 1080 x 1350 PNG, with the game's colours, the question, its options (A to D, or the two Would You Rather choices) and the game's neon flame: halo, edge light, embers and wisps, from the same data as the on-screen frame (`src/data/flame-art.ts`). Phones that can share files open their share sheet with the picture; other browsers save `afterhours-<game>.png`. The picture is prepared while the card is on screen so the tap is instant.

Only the card goes out. The image contains no names, avatars, answers, chat, room link or invitation, and nothing is uploaded; `tests/share-card.spec.ts` checks that the data behind it carries none of those. Both Sides cards are worded for "you". Two Truths and a Lie is never shareable because it shows players' own writing. Text shrinks to fit and only truncates as a last resort.

## TrustCode support delivery

The public Contact page uses the company email `hello@trustcodesystem.tech`, public phone/WhatsApp `+234 913 406 2773`, website and legal company details verified against the TrustCode website on 7 December 2026. The form has its own styles so its fields work independently of the lazy-loaded sign-in styles.

Apply migration `019_support_email_delivery.sql` before enabling the server-only `AFTERHOURS_SUPPORT_RESEND_API_KEY`. Use a Resend sending-only key restricted to `afterhours.casa`. Support mail sends from `noreply@afterhours.casa` to the fixed TrustCode inbox, with the visitor as Reply-To; it cannot select recipients. This separate key does not enable optional player marketing/notification emails or alter Neon Auth SMTP.

Messages are saved before delivery, remain available to existing authorized support reviewers, and expire in the app after 30 days. Failed sends retry on subsequent submissions or daily cleanup, at most five attempts and 40 successful support emails per day. A transaction lock and per-message provider idempotency key guard concurrent work and retries. Old pre-migration messages remain in the original queue and are not forwarded automatically. The external support inbox/provider have their own retention. Never log message bodies or keys. Test delivery with a clearly identified synthetic support message; a provider acceptance response alone does not prove inbox delivery.

## Light mode

A sun/moon button in the header (landing, account and room screens) switches between the dark site and a **white** light mode. The choice is saved on the device. The site stays dark until someone picks light, and a saved choice is applied before the page paints (`public/theme-init.js`, a separate file because the security policy only allows same-origin scripts), so there is no dark flash.

- **How it is built.** `tools/postcss-light-theme.mjs` is a PostCSS plugin that runs at build time and adds a light twin of every rule that sets a warm-neutral colour, under `html[data-theme="light"]`. Dark surfaces become white or near-white, light text becomes dark ink, translucent white borders become translucent dark ones, and the copper accent gets a deeper shade as text and borders (fills keep the original copper). Colour variables a stylesheet defines (such as `--paper`) are mapped by how they are used. The existing stylesheets are not edited, and new CSS gets a light version automatically.
- **Cards stay dark.** Game cards, their neon flames and the printed card art are skipped (`CARD_ZONES` in the plugin) and keep their own faces in both themes.
- **By hand.** Base colours, the toggle, the pure-white page and a few fixes live in `src/light-theme.css`.
- **Tests.** `tests/light-theme-plugin.spec.ts` checks the mapping, including that every light text colour becomes readable on white. `tests/theme-toggle.spec.ts` covers saving, no flash, blocked storage and the keyboard. `tests/light-mode.spec.ts` opens 15 screens at phone and desktop width in light mode and fails on any serious accessibility or colour-contrast problem.

