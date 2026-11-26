# First play and return play

This release adds an eight-round First Deal, a public invitation preview before sign-in, optional email-code entry, a clearly labelled solo example, and separate Invite someone / Find players destinations. Explicit deck selection and custom 8/16/24-round rooms remain available. There are eight games plus a mix tile, with filters based on how the games play.

New rooms use edition 3. The final configured round is Last call: each participant privately writes up to 140 characters, records up to 30 seconds, or passes. Notes reveal only after everyone playing that round responds. Participant pictures sit above the closing prompt. The short finish goes straight to replay, choosing another game, Your people or leaving; it does not show the former recap, connection questionnaire or night rating. The host can keep the same room, seats and chat while opening another game in the lounge. That path clears answers, reactions, readiness and replay votes, and creates a fresh night identifier; it rechecks profiles’ mood ceilings. Older rooms retain their original behavior.

Regulars, "play again sometime", Deal again, planned nights and daily cards are for two players. At a table of three or more the night still has Last call and the host's **Play again**, but none of those pair features appear. Regulars choices remain available in Your people → Recent nights, without a question at the end of each game. Regulars require mutual choices within seven days, have a 50-person limit, and can be silently removed. Your people includes agreed future nights, neutral downloadable calendar invitations, play preferences, and mutual opt-in daily cards. Daily choices stay private until both respond; their text conversation lasts 48 hours. Pair-based used-card history prevents repeating a card with the same partner while allowing familiar cards with a new person after fresher cards are used.

Both question games now contain 150 cards, including 60 Chill cards per game. The 204-card expansion combines the retrieved revised Know Me set with an independently authored Together set. The Small hours drop labels 50 of the new Chill cards for 30 days; those cards remain in their normal decks afterwards. All original IDs remain intact. Migration 014 changes 32 original prompts to work for two online players without resetting any history.

The release preserves the independently shipped Both Sides game and its 1,100 cards, shareable card images, compact answer layouts and flame art. Shared room configuration, preferences and mixed rosters support all eight games. Migration 015 allows edition-3 discovery invitations, preserving existing requests.

## Privacy and operations

Discovery requires an explicit choice. Availability lights last 30 or 60 minutes and are hidden when idle or busy. People can set a new-player mood ceiling, restrict their photo to people they have played with, block players, and report a profile or shared room. Attaching recent message evidence is optional. An underage report places a profile on hold pending review. `AFTERHOURS_REVIEWERS` is a server-only allowlist of verified owner email addresses; it controls the safety queue, support inbox and aggregate game metrics. A held owner can still access safety review, while gameplay remains unavailable.

The public safety, terms, help and contact pages explain the actual behavior and retention periods. Account export is authenticated. Account deletion requires explicit confirmation and managed-auth deletion before app data cleanup can proceed. No provider login bypass or production test account is introduced.

First-party measurement records content-free milestones and qualifying completed rounds. Skips and all-pass rounds do not count as activation. Seven-day activation and 14-day return measurements use mature cohorts; account-to-cohort links expire after 30 days. Vercel Analytics remains the place to view visits. Owner metrics are under Your people → Owner metrics.

## Deployment

Apply all migrations through 015 (including both uniquely named 012 files) before deploying the new runtime. They add the new tables and columns, preserve existing accounts/rooms/history, enable RLS and grant only the existing server runtime role access. Do not reseed production. Existing rooms remain compatible. Daily authenticated `/api/cleanup` removes expired data.

Neon Auth's existing SMTP configuration handles verification, email-code sign-in and password reset. Optional app alerts use a separate `RESEND_API_KEY` server environment variable. **At this release, that app sending credential is not configured:** email-alert preferences stay disabled. In-app nudges, agreed plans and calendar downloads work independently. Do not claim a reminder email was delivered merely because an outbox row exists. Before enabling app email, validate sending, provider scheduling and cancellation, unsubscribe, and the per-pair/day limit with the intended restricted credential.

## Validation

Build and lint pass. The integrated public suite passed all 126 checks, with 20 skips for private-fixture or optional artifact tests. The final three signed-in integration checks passed: mixed eight-game compatibility, same-room continuation that retains chat while clearing private state, and profile/photo persistence. A separate real two-browser offline-nudge acceptance flow passed. The full 1,100-card Both Sides audit retains every content check using native synchronous assertions, removing browser-test reporting overhead.

The earlier complete private run covered Last call privacy, mutual replay/Regulars, daily answers, agreed scheduling, moderation access and 5 MB voice transfer. Responsive layouts, accessibility, reduced motion, server-side secrecy and the production CSP were checked. Browser recordings use a fake microphone; physical-device microphone quality and new inbox delivery were not checked in this release. Production deployment identifiers and final status are recorded in the release PR.

## Closing UI update — 26 November 2026

The question card stays within its layout row while scrolling, and answers have a 16px minimum separation from Submit. Last call shows the participants above a compact prompt and keeps Record and Pass reachable on phones. The finish screen goes directly to same-room replay or leaving; connection choices remain in Your people. Production build, lint and all 29 focused browser checks passed, including measured spacing at 320/390/1366/2560px, dark/light accessibility, clickable mobile Pass controls and pair/group replay. The wider GitHub regression suite runs separately. No database or server behavior changed.
