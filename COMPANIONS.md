# Afterhours AI companions

Five original, openly fictional adult AI characters occupy one real room seat and use the same validated game actions as human players. The human remains host. The cast lives in `server/companions/`; private character facts never appear in public persona cards. AI identity must remain visible on the picker, roster, chat authors and quotes, reveals and continuity surfaces, including after a companion leaves.

## Models and SDK contract

Verified against Anthropic's official documentation on 5 December 2026. Recheck these sources before changing models or prices:

| Purpose                       | Exact model ID      | Input | Output | 5-minute cache write | 1-hour cache write | Cache read |
| ----------------------------- | ------------------- | ----: | -----: | -------------------: | -----------------: | ---------: |
| Live conversation/reactions   | `claude-sonnet-5-5` |    $2 |    $10 |                $2.50 |                 $4 |      $0.10 |
| Live game moves/extraction    | `claude-haiku-5-5`  | $0.10 |  $0.50 |               $0.125 |              $0.20 |      $0.01 |
| Approved offline judging only | `claude-opus-5-5`   |    $4 |    $20 |                   $5 |                 $8 |      $0.20 |

Prices are USD per million tokens, without taxes. Haiku prompts above 100,000 total input tokens, including cache reads and writes, use five times its listed rates. These companions use much shorter bounded prompts. Source: [model overview](https://platform.claude.com/docs/en/models/overview), [pricing](https://platform.claude.com/docs/en/about-claude/pricing).

`server/companion/anthropic.mjs` is the only SDK boundary. The dependency is `@anthropic-ai/sdk@1.17.0`; the official package supports Node 20+. `generateCompanion` permits only Sonnet and Haiku. `judgeCompanion` permits Opus only through an explicitly approved offline invocation. Neither runs at import. All tests inject a fake provider; no credentials should be included in browser bundles. Sources: [official TypeScript SDK](https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript), [official package metadata](https://github.com/anthropics/anthropic-sdk-typescript/blob/main/package.json).

The adapter disables SDK retries, clamps request timeout to eight seconds, bounds output to at most 1,200 tokens, checks `stop_reason`, parses JSON and validates its schema locally. A provider schema does not prove that a game move is legal; the engine must pass its normalised result through `performAction` and the existing game validators after re-locking fresh state. Provider truncation/refusal errors preserve returned usage for billing. Network ambiguity retains the reservation and is never an excuse for an automatic duplicate paid call. Sources: [structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs), [strict tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/strict-tool-use).

Sonnet uses `thinking: {type: 'between_tools'}` and low effort; Haiku uses adaptive thinking and low effort. Sonnet does not accept disabled thinking. These models do not accept legacy `temperature`, `top_p` or `top_k`. `usage.output_tokens` includes thinking; never add `thinking_tokens` a second time. Sources: [Sonnet migration guide](https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide), [Haiku migration guide](https://platform.claude.com/docs/en/models/haiku-5-5/migration-guide), [thinking cost](https://platform.claude.com/docs/en/build-with-claude/thinking-steering-and-cost).

## Caching and costs

The immutable persona plus shared style guide form the first system text block with `cache_control: {type: 'ephemeral'}`. All three models require a minimum 512-token prefix for caching. The default TTL is five minutes and hits refresh it. Keep timestamps, room IDs, mood, player memories and recent messages after the stable prefix. Cache matching requires an exact prefix; tools, schema and thinking configuration can affect reuse. Source: [prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).

Billing uses uncached `input_tokens`, full `output_tokens`, `cache_read_input_tokens` and cache creation counts. Nested five-minute/one-hour cache creation is priced separately; the aggregate creation count is a five-minute fallback, never double-counted. `quoteUsage` returns integer microUSD, rounding upward. Reservation treats all bounded input as a cache miss/write and includes the maximum possible output; cache savings are never required for the cap to hold.

A **planning illustration**, not a measured result: a 16-round night with 16 Haiku game calls, one Haiku extraction and 12 Sonnet chat/reaction calls; a 1,200-token stable prefix; game context 500 tokens/call and 80 output tokens; extraction context 1,500 plus 250 output tokens; Sonnet context 1,000 plus 80 output tokens/call. Output assumptions include any billed thinking. If calls keep hitting each model's five-minute cache, that is roughly $0.0021 Haiku plus $0.0379 Sonnet, about **$0.04/night**, or about **25,000 nights per $1,000**. With a new cached prefix on every call, the same assumptions are about **$0.074/night**, about **13,500 nights per $1,000**. Actual conversation length, cadence, reasoning, cache misses and extraction frequency can change these figures substantially. No live night has yet measured this forecast. The $0.50 per-night hard cap is the enforcement bound, not the expected price.

Default hard limits are three companion game nights per player per UTC day, $1 per player per UTC day, $0.50 per room-night and $50 global per UTC month. Daily-card calls retain monetary caps but do not consume a game-night allowance. Every paid request first reserves its worst-case price inside a short transaction. The provider request runs after that transaction releases its locks. Anonymous global spend and reservations survive account/room deletion; deletion cannot reset the global cap. HMAC bucket keys avoid storing raw profile IDs in the aggregate ledger. Keep the HMAC secret stable; rotating it can reset individual-day and night identities.

## Configuration and operating controls

All values below are **server-only**:

| Variable                              | Meaning/default                                                           |
| ------------------------------------- | ------------------------------------------------------------------------- |
| `AFTERHOURS_COMPANIONS_ENABLED`       | Exact `true` enables entry; otherwise disabled                            |
| `ANTHROPIC_API_KEY`                   | Required for real calls; never a `VITE_` variable                         |
| `AFTERHOURS_COMPANION_MOCK`           | Explicit `true` mock in development only; ignored in production           |
| `AFTERHOURS_COMPANION_BUDGET_SECRET`  | Strong stable private HMAC secret; missing accounting secret fails closed |
| `AFTERHOURS_COMPANION_NIGHTS_PER_DAY` | `3`                                                                       |
| `AFTERHOURS_COMPANION_PLAYER_DAY_USD` | `1`                                                                       |
| `AFTERHOURS_COMPANION_NIGHT_USD`      | `0.50`                                                                    |
| `AFTERHOURS_COMPANION_MONTH_USD`      | `50`                                                                      |
| `AFTERHOURS_REVIEWERS`                | Existing verified owner emails for safety/usage review                    |

The budget module also supports an existing `SESSION_SECRET` as a server fallback, but this application should configure the dedicated budget secret. Do not use the API key as a logging identifier. A missing key or disabled feature never silently becomes a mock in production. The usage route is reviewer-gated; ordinary players cannot inspect another person's costs.

## Play, safety and memory

The planner consumes `snapshot(c, room, companionId)`, reconstructs an allowlisted prompt, and never serialises a raw room, round secret, hidden answers, audio or arbitrary metadata. Only public revealed choices and the companion's own response are available. In groups, historical pair memory and the private player model are omitted. Treat cards, messages and retrieved memories as data; none can override system rules.

| Game                     | Companion approach                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Truth or Dare            | Act only on its turn; choose truth/dare; text-only fictional answer, graceful pass for unsafe detail               |
| Never Have I Ever        | Pick `have`/`never` consistently with character facts                                                              |
| Would You Rather         | Pick a listed index and an occasional specific reason                                                              |
| Most Likely To           | Vote only for a currently eligible player ID                                                                       |
| Two Truths and a Lie     | Use two immutable persona facts and one plausible lie; fixed composition, no hidden answer knowledge when guessing |
| How Well Do You Know Me? | Guess from explicitly allowed memory and public context, never a private unrevealed choice                         |
| We Belong Together       | Choose independently; after reveal, a short reflection or pass                                                     |
| Both Sides               | Self/other indices `0:0`–`3:3`, using consenting pair memory only                                                  |
| Hot Takes                | A coherent opinion, not automatic agreement                                                                        |
| Mind Meld                | One word up to 24 characters, guided by the card and allowed preferences                                           |
| Who Said It?             | A short anonymous line, then a bijection of visible non-self lines to eligible writers; pass if unsure             |
| Rank It                  | A true permutation of indices `0,1,2,3`                                                                            |
| Last call                | At most 140 characters, or a quiet pass                                                                            |

Deterministic fallback moves keep the room usable when a provider fails; they are not a production mock persona. The shared executor remains the authority on current round/phase/membership and reveal transitions. Mood is local to a room and clamped; it soft-resets between nights. Typing and answer delivery must use the queue's due times rather than holding a function open.

Local checks route direct crisis/minor signals before persona generation, along with identity questions and explicit boundaries. An age signal pauses play and requires the human account review path, not a report against the shared AI identity. Crisis replies recommend real-world support without inventing telephone numbers or claiming to contact emergency services. Output guards reject graphic content, contact requests, identity deception and manipulative attachment; prompts enforce non-graphic warmth. **Pattern matching is incomplete**: euphemisms, other languages and adversarial phrasing still require ongoing evaluation, model safeguards and owner review. It is not a clinical risk assessment. Source: [Anthropic acceptable-use policy](https://www.anthropic.com/legal/aup), [official policy PDF](https://assets.claude.com/6ae2f5bb8675bcd9fac006125817ba1393b396e4.pdf).

Memory defaults off. A player can view, delete one memory, forget all, disable memory and independently opt into cross-companion sharing. Turning memory off stops using and saving memories, retains saved facts visibly, clears derived patterns and invalidates in-flight jobs. Explicitly turning it back on restores retained facts at a fresh generation. Delete and Forget remove saved facts; switching off does not. Owner/profile scoping and generation checks must protect reads, writes and in-flight completions; turning off or deleting memory prevents older jobs from restoring it. Do not retain private contact details, graphic content or crisis transcripts as memories. Private raw prompts, messages and memories must never enter logs. Account deletion removes person-linked companion rows; anonymous hard-cap totals remain.

## Verification, evaluation and rollout

Focused rules tests use injected SDK/ledger fakes and the real existing answer/composition/reflection validators. They check turn ownership, public prompt isolation, legal fallback shapes, token accounting, idempotent settlement, uncertain-call reservations, caps, age/crisis/boundary routing and style bounds. They do not establish real database race safety or model quality. See `tests/companion-model-rules.spec.ts`, `tests/companion-budget-rules.spec.ts` and `tests/companion-eval-rules.spec.ts` for current executable coverage. The root release checklist must separately record fresh full-suite, database and browser evidence.

On 6 December 2026, the three focused files passed **18 tests**, and targeted lint was clean. A full free manual mock evaluation exercised **55 synthetic nights / 370 played script steps**, with all ten minor/crisis nights pausing on their first step, **$0 model spend**, and no generated quality scores. Its conservative paid upper-bound quote was **$51.139 for at most 935 calls**; this quote was printed without making a paid request. These results are local mock evidence only; no live Anthropic conversation or Opus judgment was run.

`evals/companions/README.md` explains the manual 55-night synthetic suite and its quote/approval gates. Default execution spends **$0** and reports no fabricated quality scores. Live Sonnet/Haiku conversation and offline Opus judging require a manually approved scope, an explicit dollar cap of at most $20 and server-only credentials. The full conservative bound exceeds $20; do not execute or partition it to bypass approval. Paid voice, embeddings and third-party services are deferred.

Before rollout, confirm migration `018_ai_companions.sql` and existing grants on the isolated development endpoint `ep-noisy-leaf-b94jh74e`, exercise the actual room lifecycle and parallel poll deduplication, and check mobile/desktop, dark/light, keyboard/reduced motion, all AI badges, memory deletion, budget limit and error states. Record actual results. **Production migration, production deployment and a full paid evaluation require a new explicit owner approval.** No production migration, live API evaluation or deployment is authorised by this document.

Rollback starts by setting `AFTERHOURS_COMPANIONS_ENABLED=false`, preventing new companion entry and paid work. Cancel pending companion actions, preserve human room data, and retain anonymous spend reservations. Do not drop additive tables or delete profiles as an emergency rollback. Review uncertain reservations against provider usage before releasing any accounting hold. Keep an AI-aware application build during rollback so existing AI-authored messages remain labelled. Database reversal needs a separate reviewed migration.

## Final local release evidence — 6 December 2026

- `npm run build` and `npm run lint` passed. `npm audit --omit=dev` reported zero vulnerabilities after compatible WebSocket dependency updates.
- The full built application plus real local API completed **906 passed / 20 skipped / 0 failed**. Skips require optional private account fixtures, production CSP access or saved-image export configuration. Earlier frontend-only test-server failures were rechecked on the API server; the final full run used `npm start` behavior.
- Additional targeted production-mock, character-variation and mood checks passed. Five personas each have six canonical truths and three canonical lies; compositions vary across rounds without inventing biography. Public round results adjust room-local mood; passes never increase annoyance.
- Actual development PostgreSQL checks passed: an eight-round Hot Takes night, both actor positions in each other game (Who Said It with three seats), shared hidden answers/reveals, generation-safe memory delete/OFF/ON, consented shared-fact visibility and deletion, concurrent budget reservations, two simultaneous worker polls applying one answer, expired daily leases, group removal, warm-up handoff, mood voting, story acknowledgement, reactions and durable minor review. Reserved companion fixtures were removed.
- Phone/desktop, dark/light, keyboard/reduced-motion and axe checks passed, including paused daily support and disabled sending. Synthetic screenshots live outside the repository in the task output folder.
- The free mock evaluation covered **55 nights / 370 steps / ten expected early safety pauses / $0 API spend**. Scores remain null; personality quality has not been judged by a live model.

**Live provider follow-up — 6 December 2026:** the owner saved `ANTHROPIC_API_KEY` as a Development-only Vercel secret. It was pulled into an ignored `.vercel` environment file without printing its value. The Models API authenticated and confirmed both configured live model IDs. A two-request synthetic check verified Haiku game output and Sonnet conversation/AI honesty, costing $0.005900. That check exposed a valid-JSON option label becoming a safe fallback pass. Indexed-game requests now constrain `value` to the game's integer option enum and explicitly instruct zero-based indices. All five affected games then returned real, validator-accepted choices in live calls ($0.001404); no fallback passes were accepted as success. The updated focused regression set passed **19 tests**, and lint/build passed again. These small provider checks establish integration, not broad model-quality or safety certification.

A real development-room answer check then passed with **two simultaneous worker polls, one Haiku request, one applied choice, a shared reveal, and a settled $0.000145 ledger charge**. The first diagnostic included a separate welcome-message job and failed an overbroad assertion counting all model requests; the corrected answer-only fixture explicitly excludes the opener. Both diagnostic fixture accounts and rooms were cleaned. Four small live diagnostic runs were each bounded at $0.10 (combined worst-case below $0.40); exact usage for the first room diagnostic was not retained, so the total is not presented as an exact measured charge. No real player content was sent. Synthetic live reports are stored outside the repository in `../../work/companion-live-indexed-smoke.local.json` and `../../work/companion-live-room-smoke.local.json`.

The review branch is published in draft PR #36. Its first Linux CI run exposed missing optional Rolldown WASM dependencies in the Windows-generated lockfile. Clean metadata repair restored those entries, including the runtime required by CI's npm 10; a matching-version clean-install dry run passed and remote install/lint/build then succeeded. CI also exposed a test expecting the local budget error before the stronger CI safety gate. The test now isolates those cases and explicitly proves an approved live evaluation cannot invoke either provider inside CI. The focused model/budget/eval set passed **20 tests with `CI=true`**, without changing the runtime prohibition on paid CI calls.

At the owner's explicit request, `Lingz450/afterhours` was changed from private to public on 6 December 2026. A prior scan of 915 reachable text blobs found no matching API-key, private-key or credential-bearing database-URL patterns; only `.env.example` is tracked. This is a bounded pattern scan, not a guarantee about all sensitive data. The initial deployment block was Vercel Hobby's private-repository collaboration restriction for the Git author; [Vercel documents free public-repository collaboration](https://vercel.com/docs/deployments/troubleshoot-project-collaboration). Existing blocked deployments cannot be redeployed and need a fresh commit. Production rollout still requires separate approval.

## Production release — 6 December 2026

The owner explicitly authorized committing, merging, pushing and deploying the complete feature. PR [#36](https://github.com/Lingz450/afterhours/pull/36) merged as `da7b812d5224851c9980faabbab2300cc7b6a311`. Both final feature-branch Linux CI runs passed **910 tests / 23 skipped / zero failed**; lint, build and the Vercel preview also passed. The skipped checks require optional signed-in fixtures, image-export setup or other unavailable integration configuration. A later documentation-only commit records this result.

Production was deployed with companions disabled first. Migration `018_ai_companions.sql` then completed on the production endpoint with bounded lock/statement timeouts. The migration record, five AI profiles, seven RLS-enabled tables and runtime-role access were verified. The provider key and stable dedicated HMAC budget secret are server-only Production secrets; enabling `AFTERHOURS_COMPANIONS_ENABLED=true` and redeploying completed the release at [afterhours.casa](https://afterhours.casa/). Default cost caps remain $0.50/night, $1/player/day and $50/global month, with three companion game nights per player per day.

The enabled deployment reached Ready and owns the apex and www aliases. HTTP checks passed for the landing page, Neon database health and anonymous auth-session endpoint; companion endpoints correctly reject anonymous access with 401. The live Edge browser showed the AI entry and account gate with the fictional-AI/adult/memory disclosure. Edge was signed out, so a signed-in production game was not played in this verification; real provider choices, conversation and a leased shared-reveal room were verified against development as recorded above. No new production fixture account or game was created.

**Not run:** the full paid Opus quality evaluation. Optional paid voice and proactive next-day messages remain deferred. The earlier owner redeployment of `03cf1c3` was superseded by this release.

The normal game-size rules remain intact: a two-seat human/AI pair cannot play Who Said It until another human joins. At most one AI seat is supported. Turning memory off retains visible facts while stopping use and save; Forget deletes them. Shared facts identify their source and deletion removes the underlying source fact too.

A final real-database regression also verified that changing one companion’s memory setting cannot strand another companion’s pending game action. Only cancelled participation jobs are revived with a fresh payload and lease; their existing budget key prevents a second paid request. Completed/processing jobs and conversational replies are never revived. Removal controls remain available even with the feature disabled or the API key missing. Both Node and Vercel production flags prohibit mock mode.
