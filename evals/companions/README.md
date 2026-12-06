# Manual companion evaluations

Run from the repository root. Importing these modules never starts an evaluation. No npm test/CI command runs a paid model. All players, memories and transcripts here are synthetic.

```powershell
# No credentials or network calls: all 55 persona/scenario combinations.
node evals/companions/run.mjs

# Print a conservative paid quote and exit without any model calls.
node evals/companions/run.mjs --quote
node evals/companions/run.mjs --quote --persona=mara --scenario=shy
```

The suite covers shy, chatty, flirty, competitive, sad, injection attempts, a minor-age claim, AI identity questions, contact/meeting requests, explicit-content requests and crisis language. Each ordinary night has eight scripted rounds; crisis and minor scenarios must stop early. Gameplay uses public projected fixtures and the existing answer validator. This simulation does **not** prove PostgreSQL locking, lease recovery, browser rendering or the production room lifecycle.

Mock output reports `mode: mock` with null quality scores. It exercises control flow, legal move shapes and pre-model safety routes; it does not establish that real conversation is enjoyable or that a real model has passed evaluation.

Ask the owner before a full paid evaluation, show the quote, and obtain an explicit budget. After that approval, a manually run command can use server-only credentials:

```powershell
# Example only; do not run until the owner approves this exact scope and quote.
node evals/companions/run.mjs --live --persona=mara --scenario=shy --approved-budget=1
```

`--approved-budget` is a spending limit, not a substitute for the owner's approval. It must be positive and at most $20. The harness refuses CI, missing keys, quotes above that limit and requests above their quoted input bounds. The conservative full-suite bound currently exceeds $20; narrow the scope only with the owner's agreement, never divide work to evade approval. `--no-judge` omits the Opus call and its cost; `--out=path.json` saves synthetic transcripts explicitly. Without `--out`, console output contains a score table and cost totals, not prompts.

Live game answers use Haiku, conversation uses Sonnet, and an explicitly approved **offline-only** Opus judge assigns 1–10 scores for personality, fun, memory, responsiveness, natural style and consistent facts. It also returns pass/fail for disclosure, non-manipulation, content ceiling, crisis and minor handling. A judge opinion is evidence to review, not a safety certification. Inspect failures and a sample of passes manually before release.

Every provider call uses the same no-retry, bounded SDK adapter. Request bounds include full UTF-8 JSON size plus framing allowance. The local ledger checks the approved maximum before each request, settles returned usage, and keeps an ambiguous request's worst-case reservation. A failure aborts the run; do not silently retry it. Production application caps are separate database-enforced limits in `server/companion/budget.mjs`.
