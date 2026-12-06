import { createHmac } from "node:crypto";
// USD per million tokens. A token at $1/MTok costs one microUSD.
// https://platform.claude.com/docs/en/about-claude/pricing (2026-12-05)
export const modelPrices = Object.freeze({
  "claude-sonnet-5-5": {
    input: 2,
    output: 10,
    write: 2.5,
    writeHour: 4,
    read: 0.1,
  },
  "claude-haiku-5-5": {
    input: 0.1,
    output: 0.5,
    write: 0.125,
    writeHour: 0.2,
    read: 0.01,
  },
  "claude-opus-5-5": {
    input: 4,
    output: 20,
    write: 5,
    writeHour: 8,
    read: 0.2,
  },
});
const tokens = (value) => {
  const n = Number(value ?? 0);
  if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid token count.");
  return n;
};
export function quoteUsage(model, usage = {}) {
  const base = modelPrices[model];
  if (!base) throw Error("Unknown companion model.");
  const input = tokens(usage.input_tokens),
    output = tokens(usage.output_tokens),
    read = tokens(usage.cache_read_input_tokens ?? usage.cache_read_tokens);
  const write = tokens(
    usage.cache_creation_input_tokens ?? usage.cache_write_tokens,
  );
  const hour = tokens(usage.cache_creation?.ephemeral_1h_input_tokens);
  const five =
    usage.cache_creation?.ephemeral_5m_input_tokens === undefined
      ? Math.max(0, write - hour)
      : tokens(usage.cache_creation.ephemeral_5m_input_tokens);
  const multiplier =
    model === "claude-haiku-5-5" &&
    input + read + Math.max(write, five + hour) > 100000
      ? 5
      : 1;
  return Math.ceil(
    (input * base.input +
      output * base.output +
      read * base.read +
      five * base.write +
      hour * base.writeHour) *
      multiplier,
  );
}
export function reservationCost(model, inputTokenBound, maxTokens) {
  const input = tokens(inputTokenBound),
    output = tokens(maxTokens),
    p = modelPrices[model];
  if (!p || input < 1 || output < 1)
    throw Error("Invalid companion reservation.");
  // Treat every input token as a cache miss/write; no assumed cache discount.
  const multiplier = model === "claude-haiku-5-5" && input > 100000 ? 5 : 1;
  return Math.ceil(
    (input * Math.max(p.input, p.write) + output * p.output) * multiplier,
  );
}
const envLimit = (env, key, fallback) => {
  const raw = env[key];
  if (raw === undefined || raw === "") return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};
export function budgetLimits(env = process.env) {
  return {
    nightsPerDay: Math.floor(
      envLimit(env, "AFTERHOURS_COMPANION_NIGHTS_PER_DAY", 3),
    ),
    playerDayMicrousd: Math.floor(
      envLimit(env, "AFTERHOURS_COMPANION_PLAYER_DAY_USD", 1) * 1e6,
    ),
    nightMicrousd: Math.floor(
      envLimit(env, "AFTERHOURS_COMPANION_NIGHT_USD", 0.5) * 1e6,
    ),
    monthMicrousd: Math.floor(
      envLimit(env, "AFTERHOURS_COMPANION_MONTH_USD", 50) * 1e6,
    ),
  };
}
const limited = () =>
  Object.assign(Error("Your companion play limit has been reached."), {
    code: "companion_limit",
    status: 429,
  });
const reservation = (row) => ({
  id: row.id,
  jobKey: row.job_key,
  model: row.model,
  reservedMicrousd: Number(row.reserved_microusd),
  buckets: row.buckets,
  status: row.status,
  reused: true,
});
// Caller MUST BEGIN/COMMIT a short transaction around this function. No model
// request may run while these locks are held. A global period lock gives all
// callers a single lock order and also serialises new-night accounting.
export async function reserveBudget(
  c,
  {
    profileId,
    roomId,
    nightId,
    jobKey,
    model,
    purpose,
    inputTokenBound,
    maxTokens,
    secret,
    now = new Date(),
    limits: overrides = {},
  },
) {
  if (!profileId || (!roomId && purpose !== "daily") || !nightId || !jobKey)
    throw Error("Missing companion budget identity.");
  if (!["claude-sonnet-5-5", "claude-haiku-5-5"].includes(model))
    throw Error("This model is not permitted for live companions.");
  const key =
    secret ??
    process.env.AFTERHOURS_COMPANION_BUDGET_SECRET ??
    process.env.SESSION_SECRET;
  if (!key) throw Error("Companion accounting secret is not configured.");
  const date = new Date(now);
  if (!Number.isFinite(date.getTime())) throw Error("Invalid budget date.");
  const day = date.toISOString().slice(0, 10),
    month = day.slice(0, 7);
  const hash = (s) => createHmac("sha256", key).update(s).digest("hex");
  const keys = [
    `month:${month}`,
    `day:${day}:${hash(profileId)}`,
    `night:${hash(`${roomId ?? "daily"}:${nightId}`)}`,
  ];
  const nightCountKey = `player-night:${hash(`${profileId}:${nightId}`)}`;
  const allKeys = [...keys, nightCountKey];
  const l = { ...budgetLimits(), ...overrides },
    cost = reservationCost(model, inputTokenBound, maxTokens);
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    `companion-job:${jobKey}`,
  ]);
  const old = (
    await c.query(
      "SELECT * FROM afterhours.companion_usage WHERE job_key=$1 FOR UPDATE",
      [jobKey],
    )
  ).rows[0];
  if (old) return reservation(old);
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    `companion-${month}`,
  ]);
  const expiry = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 2, 1),
  ).toISOString();
  for (const k of allKeys)
    await c.query(
      "INSERT INTO afterhours.companion_budget_buckets(key,expires_at) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [k, expiry],
    );
  const rows = (
    await c.query(
      "SELECT * FROM afterhours.companion_budget_buckets WHERE key=ANY($1::text[]) ORDER BY key FOR UPDATE",
      [allKeys],
    )
  ).rows;
  const buckets = keys.map((k) => rows.find((r) => r.key === k));
  if (buckets.some((b) => !b)) throw Error("Budget bucket unavailable.");
  const counted = rows.find((r) => r.key === nightCountKey);
  if (!counted) throw Error("Night counter unavailable.");
  const newNight = purpose !== "daily" && Number(counted.nights) === 0;
  const caps = [l.monthMicrousd, l.playerDayMicrousd, l.nightMicrousd];
  if (
    buckets.some(
      (b, i) =>
        Number(b.reserved_microusd) + Number(b.spent_microusd) + cost > caps[i],
    ) ||
    (newNight && Number(buckets[1].nights) >= l.nightsPerDay)
  )
    throw limited();
  const row = (
    await c.query(
      "INSERT INTO afterhours.companion_usage(profile_id,room_id,night_id,job_key,model,purpose,reserved_microusd,buckets) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *",
      [profileId, roomId, nightId, jobKey, model, purpose, cost, keys],
    )
  ).rows[0];
  await c.query(
    "UPDATE afterhours.companion_budget_buckets SET reserved_microusd=reserved_microusd+$2,spent_microusd=spent_microusd+$3,nights=nights+$4 WHERE key=ANY($1::text[])",
    [keys, cost, 0, 0],
  );
  if (newNight)
    await c.query(
      "UPDATE afterhours.companion_budget_buckets SET reserved_microusd=reserved_microusd+$2,spent_microusd=spent_microusd+$3,nights=nights+$4 WHERE key=ANY($1::text[])",
      [[keys[1], nightCountKey], 0, 0, 1],
    );
  return { ...reservation(row), reused: false };
}
// A timeout may have been billed remotely. Keep its worst-case reservation
// until actual usage is known; never automatically retry an uncertain job.
export async function settleBudget(
  c,
  r,
  usage = {},
  { uncertain = false } = {},
) {
  const row = (
    await c.query(
      "SELECT * FROM afterhours.companion_usage WHERE id=$1 FOR UPDATE",
      [r.id],
    )
  ).rows[0];
  if (!row || row.status === "settled") return;
  if (uncertain) {
    await c.query(
      "UPDATE afterhours.companion_usage SET status=$2,cost_microusd=$3 WHERE id=$1",
      [row.id, "uncertain", 0],
    );
    return;
  }
  const cost = quoteUsage(row.model, usage);
  await c.query(
    "SELECT * FROM afterhours.companion_budget_buckets WHERE key=ANY($1::text[]) ORDER BY key FOR UPDATE",
    [row.buckets],
  );
  await c.query(
    "UPDATE afterhours.companion_budget_buckets SET reserved_microusd=reserved_microusd+$2,spent_microusd=spent_microusd+$3,nights=nights+$4 WHERE key=ANY($1::text[])",
    [row.buckets, -Number(row.reserved_microusd), cost, 0],
  );
  const input = tokens(usage.input_tokens),
    output = tokens(usage.output_tokens),
    read = tokens(usage.cache_read_input_tokens ?? usage.cache_read_tokens),
    write = tokens(
      usage.cache_creation_input_tokens ?? usage.cache_write_tokens,
    );
  await c.query(
    "UPDATE afterhours.companion_usage SET status=$2,cost_microusd=$3,input_tokens=$4,output_tokens=$5,cache_read_tokens=$6,cache_write_tokens=$7 WHERE id=$1",
    [row.id, "settled", cost, input, output, read, write],
  );
  return { costMicrousd: cost };
}
