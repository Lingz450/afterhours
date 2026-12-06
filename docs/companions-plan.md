# Afterhours AI Companions Implementation Plan

> For agentic workers: use the requested subagent-driven development workflow, task-level tests and review, then verification before completion. The user authorizes all local reversible work; no additional design approval is inferred from upstream skills.

**Goal:** Offer five openly AI adult characters who play all twelve games through existing rules, respond naturally, and optionally remember an individual player across nights.
**Architecture:** Human authentication, invitations and capability checks remain at the HTTP boundary. Export the existing validated room mutation as `performAction(client, room, members, actorProfile, action, input)` and reuse it for companions. A database outbox leases work in short transactions, calls Claude outside room locks with a strict timeout, then re-locks and validates the action's night/round/card before applying it. Every private prompt uses the companion's own public projection, never other unrevealed answers or round secrets.
**Tech stack:** Existing React/TypeScript/Vite/Radix/Motion, Express/PostgreSQL/Neon Auth, Anthropic Messages SDK, Playwright. No new paid service, worker, embedding store or voice provider.
**Spec:** [companions-spec.md](companions-spec.md)

## Global constraints

- Feature branch `feat/ai-companions`; phase commits only. No push to main, production migration or production deployment without the user's new yes.
- One additive migration `018_ai_companions.sql`; apply only after verifying the development endpoint `ep-noisy-leaf-b94jh74e`. Preserve existing profiles, rooms, cards and history; never run a production seed.
- At most one AI seat per room; human always hosts. Five shared persona identities are not authenticated users and never enter human discovery, nudges, mail recipients, review targets or activation cohorts.
- Disclose AI at every identity surface, including canonical chat quotes after departure. Reuse illustrated faces, tokens, SVG icons, themed dropdowns and scrollbars. Preserve light mode, keyboard/touch operation and reduced motion.
- Real integration is off unless `ANTHROPIC_API_KEY` and the feature flag are configured. Mock mode is explicit development-only and never silently substitutes for a production companion. Automated tests inject the fake provider and spend no credit.
- Sonnet 5.5 for conversation, Haiku 5.5 for game/extraction/classification, Opus 5.5 for manually approved offline judging only. Model IDs and prices are verified against official documentation and recorded in COMPANIONS.md.
- Conservative defaults: three companion nights/player/day, $1/player/day, $0.50/room-night, $50/global/month. All configurable downward/upward by owner env; atomic worst-case reservations enforce caps before provider calls. Ambiguous timeouts retain their reservation. Non-identifying aggregate budget buckets survive room/account cleanup.
- Use brief prompts and bounded tokens; at most one bounded model request per authenticated room request. No detached background promises. Fresh state and lease checks prevent double actions and late replies in a different round.
- Memory defaults off until explicitly enabled. Off/forget/delete increments a generation, cancels stale jobs and prevents in-flight completions from restoring deleted memories. No private past memory is used in groups by default; no cross-companion memory without a separate opt-in. No raw personal prompts, transcripts or memories in logs.
- Crisis/minor/boundary handling runs before budgets or persona chatter. No graphic sexual output, manipulative attachment, fabricated human identity, requests for money/photos/contact/meetups or discouragement of real relationships. Explicit age signals quarantine the human using safety_reports, never the global persona. AI feedback has a separate owner view.
- Optional paid voice and large real eval runs are deferred for approval; never send a real test email or sign up for services.

## Review focus

1. Poll retries and two tabs must cause one billed job and one action, with no room lock held during the provider request.
2. New rounds/continued nights, a removed AI, a blocked relationship or deleted/disabled memory invalidate old completions.
3. A shared persona must not leak prior users' history or any player's unrevealed choices/private pair memory in a group.
4. A provider timeout, refusal, invalid structured output or exhausted budget must leave a usable room and clear AI status without impersonating human connection failures.
5. All game phases, particularly lie composition, Both Sides pairs, Who Said It guesses and reflection stages, must use real validators and current eligible players.

## Shared contracts

- `performAction(c, room, members, actorProfile, action, input={})`: the existing validated room action including reveal/record/save/revision epilogue. HTTP owns user auth/invite/capability/membership gates; trusted companion execution cannot act as host, join arbitrary rooms, or bypass game validation.
- `membersFor(c, roomId, viewerId?)`, `snapshot(c, room, viewerId)`: exported existing helpers, carrying `isCompanion` and `companionKey` plus queue-derived `thinking`.
- `queueRoomWork(c, room, members)`: cheap deduplicated queue writes only. `processRoomWork(pool, roomId, options?)`: one bounded claimed job outside the human transaction; receives the shared executor through dependency injection to avoid cycles.
- New API `/api/online/companions`: GET returns `{enabled,configured,personas,relationships}`. POST actions `create` (companionKey,config,memoryEnabled), `add` (roomId,companionKey,warmup,keepOnJoin), `remove` (roomId), `request-remove` (roomId), `settings` (companionKey,memoryEnabled,shareAcrossCompanions), `forget` (companionKey,memoryId optional), and `daily-answer` as required. Successful room mutations return `{room,invite?}`. All identity comes from authenticated human profile, never a client-supplied owner ID.
- GET `/api/online/companion-memory?companionKey=...`: `{companionKey,memoryEnabled,shareAcrossCompanions,memories}`. POST actions are authenticated owner-scoped delete/forget/settings. GET `/api/online/companion-usage`: reviewer-only `{totals,daily,models,purposes,projectedMonthlyUsd,limits}`; ordinary users never see another user's spend.
- Public persona fields: key,name,bio,age,avatar,color,bestAt,flirtLevel; full backstory and style facts remain server-only.
- Member/author/quote/mention markers: `isCompanion?:boolean`, `companionKey?:string`; chat uses canonical `authorIsCompanion`, `authorCompanionKey`. Room `companion` projection includes key,profileId,status (`idle|thinking|typing|retrying|limit|paused|leaving`), pending/error/retryAt/limit text, warmup/keepOnJoin, removeRequested and optional support resource links. No prompt/memory/token/key leakage.

## Phase 1 — common rules and a working mocked Hot Takes companion

- [x] Add the migration: nullable-auth companion profile marker/key, five seeded adult identities; relationships/memories/player-model/usage/budget buckets/actions/reporting fields with RLS/runtime CRUD and deletion behavior.
- [x] Write failing validator/executor tests for companion turn eligibility and Hot Takes hidden-answer projection; extract shared performAction without changing human behavior.
- [x] Implement short-transaction job lease/dedup/night checks and an injected fake provider. A host creates a takes room, starts, answers and reveals with the AI through the same action code.
- [x] Preserve human-only discovery/nudges/mail/cohorts; account cleanup and host promotion must not treat shared AI as a human.
- [x] Verify development endpoint, apply migration there only, and exercise isolated reserved development fixtures; no production data writes.
- [x] Run targeted existing rules and new Hot Takes integration; commit a working foundation.

## Phase 2 — five personas, provider, all games and conversational rhythm

- [x] Store original cast data as one module per persona plus shared style guide: Mara (night-owl bartender), Ellis (quiet overthinker), Tobi (Lagos hype friend), Jules (dry competitive), Noa (romantic). Include immutable facts, fictional age 23–35, opinions, tells and texting/mood data.
- [x] Add provider-only SDK module with cached system prefix, structured outputs, short timeout, token limits and no retries that could double spending. No Opus in live paths.
- [x] Implement atomic daily/night/month budget reservation and content-free usage settlement; test parallel requests, ambiguous timeout and cleanup survival.
- [x] Planner builds only public view plus allowed memory. Cover truth/dare, never, rather, likely, lies compose/guess, knowme, together/reflection, bothsides, takes, meld, whosaid/guess, rank and Last call. Always validate before execution; a safe pass is preferable to an invalid fabricated pick.
- [x] Schedule real typing state, bounded delayed answer delivery, 1–3 short chat bubbles, selective reveal reactions, explicit honesty replies and at most one quiet nudge. Clamp room-local persona mood and reset gently next night.
- [x] Crisis/age checks and non-manipulative/non-graphic output guards precede persona replies; retain reporting and blocking for AI messages.
- [x] Test every phase with canned model responses and failures; commit.

## Phase 3 — private memory and usage controls

- [x] Owner-scoped relationships and generation-guarded memory insert/select/delete. Extract at most once/eight rounds or finish; boundaries highest priority, avoid automatically storing contact details or sensitive crisis content.
- [x] SQL/code aggregates use only a consenting person's own rows for favourite games/moods, Hot Takes patterns, text length, emoji/language hints and meld preferences. Do not persist pass-rate judgments in user-facing copy or use them to pressure anyone.
- [x] Retrieve bounded relevant memories; require separate cross-companion opt-in and suppress historical pair memory in groups. Rolling room summary remains temporary.
- [x] Add memory screen, off switch, delete-one, forget-all confirmation and owner-only cost dashboard. Generation protects every provider completion.
- [x] Extend account deletion to purge all person-linked companion data while retaining anonymous global budget totals; commit.

## Phase 4 — full product entry and continuity

- [x] Add AI entry on landing and account flow; preserve intent through verification. Persona picker uses existing illustrated avatars, AI badges, adult-fictional age and first-use data/memory disclosure.
- [x] Use normal room setup with chosen companion; companion gets a real seat and cannot host. Support 1–7 humans plus one AI, capacity and per-game minimums.
- [x] Lounge warm-up supports a real friend's arrival and host keep/leave choice. Human request-to-remove is visible to host; only host removes. Stop pending work and say one goodbye before deactivation when appropriate.
- [x] Daily cards and planned nights use explicit companion relationships and in-app reminders, never fake human nudges/email. Reuse community routes and rules with human/AI eligibility handled explicitly.
- [x] AI badges on every visible name/avatar surface, canonical chat/quote identities retained after leave; queue-derived thinking and typing, graceful retry/limit/support states.
- [x] Render picker, room, memory, limits and owner usage on phone/desktop, dark/light, reduced motion; axe and keyboard tests. Commit.

## Phase 5 — evaluation harness, documentation and final verification

- [x] Add manually invoked scripted 8-round nights and offline/mock evaluator; full live run requires explicit opt-in, cost quote and $20-per-run guard. No evals in CI or at import.
- [x] Add COMPANIONS.md: model prices/caching sources, token and dollar assumptions per 16-round night, $1000 night estimate, flags, budget limits, privacy/retention, development test evidence and rollout/rollback instructions.
- [x] Run npm run lint, npm run build, npm test and npm audit --omit=dev, inspect all new rendered screens, review auth/cross-user/prompt injection/safety/budget failures and remove any test secrets/artifacts from commits.
- [x] Propose optional ideas only after core works; defer paid TTS, embeddings, relationship unlocks, new-day proactive messages and difficulty manipulation.
- [x] Report exact mock/live results and remaining failures. Obtain explicit owner authorization before production migration/deploy and keep the full paid evaluation separately gated.

## Release evidence and remaining boundary

All implementation phases were committed on `feat/ai-companions`, pushed, and merged through PR #36 after the owner's explicit release authorization. The phases share the same executor, queue and privacy helpers; the foundation, runtime, memory controls, product integration and evaluation/documentation form separate commits. Migration 018 was verified in development and then applied to production. Production secrets, the enabled deployment, health/auth checks and the live signed-out entry were verified. The full paid evaluation remains deferred.

The Models API authenticated, real Haiku choices passed the shared answer validators in all five indexed-choice games, and a real Sonnet reply explicitly acknowledged its fictional AI identity. A real development room completed a shared reveal with two concurrent polls, one provider call and settled usage. An initial label-versus-index issue was corrected with per-game numeric schema constraints; the final focused set passed 20 tests with CI enabled, including the prohibition on paid CI calls. These limited synthetic calls are provider integration evidence, not a full paid evaluation or model-quality certification. Production secrets and rollout were subsequently completed under the owner's explicit instruction. Paid voice and proactive next-day messages remain deferred.

The earlier local full application run passed 906 tests, skipped 20 optional checks and failed none. Both final Linux CI runs passed 910 tests, skipped 23 optional checks and failed none. Build, lint and the production-dependency audit passed. Separate real development database and targeted character/mood/mock-gate checks passed. Production is live; the larger paid quality evaluation remains separately gated. COMPANIONS.md records the exact verification limits.
