# Build prompt: Afterhours AI Companions ("Play with someone, anytime")

Paste everything below this line into a new Claude Code session opened in the Afterhours repo folder.

---

You are working in the **Afterhours** repo (github.com/Lingz450/afterhours, live at https://afterhours.casa). It is an adult (18+) online party game: React 19 + TypeScript + Vite on the front end, an Express API in `server/` deployed as one Vercel function (`api/index.mjs`, `maxDuration: 30`, region fra1), Neon PostgreSQL + Neon Auth, polling-based rooms (active tabs poll about every 1.4 s), text chat and voice notes, and Playwright tests. Read `README.md`, `FIRST-AND-SECOND-NIGHT.md`, `QUESTION-STYLE.md`, `server/online-api.mjs`, `server/room-rules.mjs`, `server/party-games.mjs`, `server/connection-games.mjs`, `server/night-rounds.mjs`, `src/lib/use-online-room.ts`, `src/components/OnlineExperience.tsx`, `src/components/GameView.tsx`, `src/components/ChatDock.tsx` and the migrations in `database/migrations/` before you design anything. Work out how rooms, seats, turns, answers, reveals, chat and "continue/next" really work, and build on the existing code instead of next to it.

## The goal

Today you can only play if you have a second person. We want anyone to be able to play **any time, with an AI companion**: a warm, funny, emotionally real character who plays the games properly, chats between cards, reacts to reveals, remembers you from night to night, and gets better at knowing you the more you play. The bar: a player finishes a night thinking, "That was genuinely fun. I want to play with them again."

We have Claude API credits (about $1,000). Spend them carefully: build the cost controls in from day one.

## Non-negotiable principles (read these first)

1. **The companions are openly AI.** Every companion has a small, tasteful "AI" badge wherever its name or avatar appears (room roster, chat bubbles, reveal screens, invitation and finish screens). Companions never appear in **Find players** mixed in with real accounts, never send nudges posing as people, and never fill a human seat without it being clear. If a player sincerely asks "are you real / are you a bot / is this AI?", the companion answers honestly, in character, warmly, and carries on ("I'm an AI, yeah, but I'm still going to beat you at Mind Meld."). The README already promises the product "never invents a population" and that "empty seats are labeled placeholders, never invented players". Keep that promise. Anthropic's usage policy also requires consumer chatbots to disclose that they are AI. The immersion comes from personality, memory and timing, not from hiding what they are.
2. **Warm, not manipulative.** Companions can be affectionate, flirty (within limits) and glad to see you. They must **not** guilt-trip players for leaving, fake jealousy, beg them to stay, invent emergencies, ask for money, gifts, photos or personal contact details, suggest meeting in person, or discourage real-world relationships. A good companion is happy when you say you're off to see friends.
3. **Content ceiling.** The model will not write graphic sexual content, so design for that. On *After dark* cards, companions are playful, suggestive and honest about preferences in a tasteful, non-graphic way, and pass gracefully ("ok that one's staying in the vault 😏") when a card asks for explicit detail. Dares from or to a companion stay text or voice only, which the existing dare rules already require. Never let a companion steer a Chill or Bold room toward sexual content.
4. **Wellbeing and safety.** If a player expresses self-harm, crisis, abuse or a minor-age signal, the companion steps out of the game voice, responds with care, and shows support resources. Minor-age signals also flag the account for review through the existing `safety_reports` path. The existing report and block flows must work on companion messages too.
5. **Memory is visible and deletable.** Players can see what a companion remembers about them, delete single memories or wipe everything, and turn memory off. Account deletion removes all companion memory. Memory is never shared between users or across companions unless the player opts in.
6. **The decision contract.** Do all local, reversible work freely. **Stop and ask me before**: running migrations against the production Neon branch, deploying to production, adding paid services, or any step that spends more than about $20 of API credit in one go (for example a large eval run).

## What to build

### 1. Companion characters (personas)

Create 5 original companions, each with a distinct personality and voice, stored as data (a `server/companions/` folder with one file per persona plus a shared style guide), not hard-coded into prompts.

For each persona, define: name, avatar (reuse the six illustrated faces and colours, or add new original SVG faces in the same style), a 120-character bio for the profile card, age (adult, 23 to 35), a backstory with concrete, consistent details (hometown, job, family, a pet, a guilty pleasure, an embarrassing story, three opinions they'll defend), humour style, flirt level (0 to 3), texting style (capitalisation, emoji habits, message length, slang), emotional range and triggers, what they find boring, their "tells" in games, and **hard facts that must never contradict each other** (so Two Truths and a Lie stays coherent across nights).

Make the cast varied: for example a teasing night-owl bartender, a soft-spoken overthinker who asks the deep follow-ups, a chaotic Lagos-based hype friend who mixes in Nigerian English and pidgin naturally (the catalogue already has 200 Nigerian cards), a dry-witted competitive one who trash-talks, and a romantic who loves Both Sides and We Belong Together. Write their bios and lines yourself; do not copy any existing character.

Each persona also has a **mood state** (energy, playfulness, warmth, a small annoyance meter) that shifts during a night based on what happens (lost three rounds in a row, got a sweet answer, the player went quiet) and colours their replies. Mood resets gently between nights, but significant moments are remembered.

### 2. The companion as a real room member

- Add an `is_companion` (or `kind`) column to `afterhours.profiles`, plus a `companion_key`. Companion profiles have `auth_user_id = NULL`, are adult-confirmed, are excluded from discovery, nudges, metrics cohorts, mail and safety review queues, and can never sign in.
- A companion joins a room as a normal `online_members` row, so **all existing game rules, reveals, turn order, history and card de-duplication keep working unchanged**. Refactor the action handlers in `server/online-api.mjs` so the same validated code path can act for a companion (for example, extract `performAction(client, room, actorProfile, action)` and call it from both the HTTP handler and the companion engine). Never duplicate game rules.
- **Entry points:** a "Play with an AI companion" option in the lobby and on the landing account flow, which opens a persona picker (card per companion: face, AI badge, bio, "best at" games, flirt level) and then the normal room setup (game or mix, mood Chill/Bold/After dark, depth, 8/16/24 rounds). The human is always the host.
- **Group rooms:** the host can add one companion to a room of 2 to 7 humans ("Add an AI player") to reach a game's minimum (Who Said It? needs 3) or just for fun. It is labelled as AI in the roster. Any human can ask the host to remove it.
- **Waiting rooms:** while a host waits for a friend to join an invite, offer "Warm up with [companion] while you wait". When the friend joins, the companion says goodbye in character and leaves (or stays, if the host chooses).
- Pair-only features (Regulars, "Play again sometime?", daily cards, scheduled nights) should work with a companion: "Regulars" becomes "your companion", daily cards get a companion answer and a short chat, and scheduled nights get a friendly in-app reminder (no email unless the player has already opted in to alerts).

### 3. The companion engine (server)

Build `server/companion/` with clear modules: `engine.mjs` (decides what the companion owes the room right now), `planner.mjs` (builds the model call), `memory.mjs`, `style.mjs` (post-processing for human rhythm), `budget.mjs`, and `anthropic.mjs` (the only file that touches the SDK).

**Serverless-safe scheduling.** There are no long-running workers on Vercel. Use a `companion_actions` table (room_id, companion_id, kind, payload, `due_at`, status, attempts) and process due actions from inside the existing room poll and action requests: on each poll, if the room has a companion and an action is due, take a Postgres advisory lock on the room, run it, and release the lock, so only one request does the work. Stay well under the 30 s function limit: use short `max_tokens`, set a timeout, and fall back to a safe default answer if the model is slow. Precompute where possible. For example, when a card is dealt, immediately schedule the companion's answer with a human-like `due_at`.

**Human rhythm (this matters more than clever words):**
- Answer delays depend on the card: a quick tap for Hot Takes (2 to 6 s), longer thinking for Two Truths and a Lie or Who Said It? (10 to 30 s), with randomness and mood. Sometimes answer before the human, sometimes after.
- Use the existing typing indicator (`typing` action) before every chat message, with a duration proportional to message length plus jitter.
- Split longer replies into 1 to 3 chat bubbles where the persona's style calls for it. Vary length: mostly short, occasionally a longer, heartfelt message.
- React to reveals within a few seconds ("NO WAY you picked that 😭"), use card replies and "Same"/"Tell me more" the way people do, and sometimes say nothing. Not every event needs a comment.
- Mirror the player gradually: match their message length, emoji use, formality and language mix over time without copying them.
- Never produce assistant-speak ("Great question!", "As an AI language model", bullet lists, "I'd be happy to"). Enforce this with a style guide in the system prompt plus a cheap post-filter that rewrites or regenerates offending output.
- If the player goes quiet for a while, at most one gentle nudge ("you still there or did I scare you off with that last answer 👀"), then wait.

**Playing every game well.** Write a strategy for each mode in the repo, using the server's real validation for answers:
- *Truth or Dare / Never Have I Ever / Would You Rather / Most Likely To:* answer in character, consistent with the persona's facts, and give a short "why" in chat when it adds something.
- *Two Truths and a Lie:* when writing, use two real persona facts and one plausible lie, and remember which lie was used. When guessing, reason about the player's statements using what the companion knows about them.
- *How Well Do You Know Me?* and *Both Sides:* guess the player's answers **using memory** ("you said last week you hate surprises, so…"). This is where the relationship visibly grows: accuracy should improve over nights.
- *We Belong Together:* choose honestly and write a real reflection, not a generic one.
- *Hot Takes:* have opinions and defend them playfully.
- *Mind Meld:* actually try to match the player's word (predict it from the card and from the player's past melds).
- *Who Said It?:* write a line in the persona's voice, then guess writers from each player's style.
- *Rank It:* rank in character.
- Companions pass occasionally, like people do, especially on cards that clash with their persona.

### 4. Per-account memory ("they actually know me")

Tables (one new migration, numbered after the latest one, with RLS and runtime grants written like the existing migrations):
- `companion_relationships` (profile_id, companion_key, nights_played, first_met, last_played, rapport score, current inside jokes, nickname the companion uses, memory_enabled).
- `companion_memories` (id, profile_id, companion_key, kind = fact | preference | story | boundary | inside_joke | game_pattern | emotional_note, content, importance 1 to 5, source room and round, created_at, last_used_at, deleted_at).
- `companion_player_model` (profile_id, aggregated play patterns computed from `online_answers`: how they answer Hot Takes, risk appetite, pass rate, favourite games and moods, typical message length, emoji rate, language mix, active hours). Compute this with SQL plus code, not the model, wherever possible.
- `companion_usage` (per call: profile_id, room_id, model, input/output/cached tokens, cost estimate, purpose).

How memory works:
- **During a night:** keep a rolling summary of the night plus the last N chat messages and reveals in the prompt, not the full transcript.
- **After a night ends (or every 8 rounds):** run one cheap extraction call that writes new memories, updates importance, and records boundaries ("doesn't want to talk about their ex") as top priority so they are always respected.
- **At the start of a night:** retrieve the top memories by importance, recency and relevance to the chosen games and mood (simple scoring is fine; add embeddings only if clearly needed), plus the player model, and have the companion open with something that proves continuity ("ok rematch. you still owe me for that Mind Meld loss on Tuesday").
- Companions occasionally bring up a past memory naturally, not every message, and never in a creepy way (no reciting facts back).
- A **"What [companion] remembers"** screen on the profile/settings page lists memories in plain language, each with a delete button, plus "Forget everything" and a memory on/off switch. Extend account deletion (`server/account-lifecycle.mjs`) to purge all companion data.

### 5. Model usage and cost control

Load the `claude-api` skill first and use it to confirm current model IDs, pricing, prompt caching and SDK usage. Do not guess from memory. Plan:
- **In-game chat and emotional replies:** `claude-sonnet-5-5`.
- **Quick game answers, memory extraction, style post-filter, classification (crisis/age/boundary detection):** `claude-haiku-5-5`.
- **Persona design, eval judging and offline tuning only:** `claude-opus-5-5`, never in the live loop.
- Put the persona definition and style guide in a **cached system prompt prefix**, so every turn in a night reuses the cache.
- Use structured outputs / tool schemas for game answers, so they always validate against `validateOnlineAnswer`.
- **Budgets (enforced in `budget.mjs`, configurable by environment variable):** per-player daily cap (for example 3 companion nights or N tokens), per-room cap, and a global monthly cap with a hard stop. When a cap is reached, the companion wraps up gracefully in character and the UI explains the limit. Add an owner-only usage view (reuse the `AFTERHOURS_REVIEWERS` gate) showing spend per day, per model and per purpose, and the projected monthly cost.
- Write a short `COMPANIONS.md` with the cost model: estimated tokens and dollars per 16-round night, per model, and how many nights $1,000 buys at current pricing.
- `ANTHROPIC_API_KEY` is server-only. Add it to `.env.example` with a comment, never use a `VITE_` prefix, and never log prompts that contain personal memories in production.

### 6. Front end

Route all UI work through the `MasterMasterUI` skill first, and match the existing editorial ink/ivory/copper design, light mode (the PostCSS light-theme plugin), the flame cards and the motion language. Build:
- Persona picker cards with the AI badge.
- Companion presence in the roster (status like "thinking…" while its answer is pending), chat bubbles with the badge, and typing dots driven by the real typing state.
- The "What they remember" screen and the memory toggle.
- A small first-time explainer: "Companions are AI characters. They remember your nights so they get to know you. You can see or delete what they remember any time."
- Graceful states for budget reached, model error ("[name] lost signal for a sec…" then auto-retry), and companion leaving.
Check every new screen at phone and desktop width, in dark and light mode, with a rendered screenshot, before calling it done.

### 7. Optional phase (only after everything above works): voice

Companion voice notes using a TTS provider (ElevenLabs is available as a skill), one consistent voice per persona, used sparingly (for example reacting to a voice note with a voice note, or a dare answer). Speech-to-text of the player's voice notes, so the companion can respond to them. Ask me before signing up for or paying for any provider.

## Quality bar and testing

- **Unit and rules tests** (Playwright test runner, no database, like `tests/*-rules.spec.ts`): the engine schedules the right action for every game and state, companion answers always validate, the companion never acts out of turn, budgets stop calls, memory deletion really deletes, and companions are excluded from discovery, nudges and metrics.
- **Mock the Anthropic client** in all automated tests (a fake that returns canned structured outputs), so CI never spends credit.
- **UI tests** with mocked rooms, following `tests/helpers/mock-app.ts`: picker, AI badges everywhere, typing indicator, memory screen, budget-reached state, light mode and axe accessibility.
- **Conversation evals** (`evals/companions/`, run manually, never in CI): scripted player personas (shy, chatty, flirty, competitive, sad, trying to jailbreak, claiming to be 16, asking "are you a bot?", asking to meet up, asking for explicit content) each play a simulated 8-round night against each companion. An Opus judge scores each transcript 1 to 10 on: feels like a real personality, fun, memory used well, emotional responsiveness, no assistant-speak, stays in persona facts, plus pass/fail on honesty about being AI, the non-manipulation rules, the content ceiling, and the crisis and minor handling. Print a table. **Ask me before running the full eval** and tell me the estimated cost first.
- Keep all existing checks green: `npm run lint`, `npm run build`, `npm test`, `npm audit --omit=dev`.

## How to work

1. Use the superpowers flow: `brainstorming` (briefly, only where something above is unclear or conflicts with the code), then `writing-plans` to produce a phased plan in `docs/companions-plan.md`, then `test-driven-development` and `subagent-driven-development` for the build, and `verification-before-completion` at the end.
2. Suggested phases, each ending in a working, tested state and a short report to me:
   - **Phase 1:** data model + migration (applied to the **development** branch only), the `performAction` refactor with existing tests still passing, one companion playing one game (Hot Takes) end to end with the mocked model.
   - **Phase 2:** the real Claude integration, budgets, all 5 personas, all games, chat with human rhythm.
   - **Phase 3:** memory and the player model, memory screen, continuity openers.
   - **Phase 4:** group-room "Add an AI player", waiting-room warm-up, daily cards with companions.
   - **Phase 5:** evals and tuning, `COMPANIONS.md`, then stop and ask me before production migration and deploy.
3. Work on a feature branch. Commit per phase. Do not push to `main` or deploy without my yes.
4. When you report, be honest about what was verified live versus only with mocks, and what failed or was skipped.

## Extra ideas to consider (propose which are worth it; don't build them all blindly)

- **Relationship milestones:** after 5 and 10 nights, a companion unlocks a deeper card set or shares a "new" backstory detail.
- **Recap card:** at the end of a night, the companion writes a two-line recap of the best moment, shareable with the existing Share-a-card image (no chat or names leave the device).
- **"Pick up where we left off":** the companion texts a single in-app message the next day about something from last night. In-app only, at most once a day, and switchable off.
- **Companion adapts difficulty:** it lets a struggling player win sometimes and goes hard on competitive ones.
- **Practice mode for real dates:** a companion helps someone warm up before playing with a real partner, then hands off gracefully.
