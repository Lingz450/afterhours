import { test, expect } from "@playwright/test";
import {
  quoteUsage,
  reservationCost,
  budgetLimits,
  reserveBudget,
  settleBudget,
} from "../server/companion/budget.mjs";

test("billing includes cache and thinking output exactly once", () => {
  expect(
    quoteUsage("claude-sonnet-5-5", {
      input_tokens: 1000,
      output_tokens: 200,
      cache_read_input_tokens: 1000,
      cache_creation_input_tokens: 1000,
      output_tokens_details: { thinking_tokens: 50 },
    }),
  ).toBe(6600);
  expect(
    quoteUsage("claude-haiku-5-5", { input_tokens: 100001, output_tokens: 1 }),
  ).toBe(50003);
  expect(reservationCost("claude-sonnet-5-5", 1000, 200)).toBe(4500);
  expect(() => quoteUsage("unknown", {})).toThrow();
  expect(budgetLimits({}).nightsPerDay).toBe(3);
});
test("malformed usage and reservations cannot undercount spend", () => {
  expect(() => quoteUsage("claude-sonnet-5-5", { input_tokens: -1 })).toThrow();
  expect(() => reservationCost("claude-sonnet-5-5", Infinity, 10)).toThrow();
  expect(() => reservationCost("claude-sonnet-5-5", 10, 0)).toThrow();
});

class Ledger {
  usage = new Map<string, any>();
  buckets = new Map<string, any>();
  async query(sql: string, v: any[] = []): Promise<any> {
    if (sql.includes("pg_advisory_xact_lock")) return { rows: [] };
    if (
      sql.includes("FROM afterhours.companion_usage") &&
      sql.includes("job_key")
    )
      return {
        rows: [...this.usage.values()].filter((r) => r.job_key === v[0]),
      };
    if (sql.includes("INSERT INTO afterhours.companion_budget_buckets")) {
      if (!this.buckets.has(v[0]))
        this.buckets.set(v[0], {
          key: v[0],
          reserved_microusd: 0,
          spent_microusd: 0,
          nights: 0,
        });
      return { rows: [] };
    }
    if (sql.includes("FROM afterhours.companion_budget_buckets"))
      return { rows: v[0].map((k: string) => this.buckets.get(k)) };
    if (sql.includes("INSERT INTO afterhours.companion_usage")) {
      const row = {
        id: "reservation-" + this.usage.size,
        profile_id: v[0],
        room_id: v[1],
        night_id: v[2],
        job_key: v[3],
        model: v[4],
        purpose: v[5],
        reserved_microusd: v[6],
        buckets: v[7],
        status: "reserved",
      };
      this.usage.set(row.id, row);
      return { rows: [row] };
    }
    if (sql.includes("FROM afterhours.companion_usage"))
      return { rows: [this.usage.get(v[0])].filter(Boolean) };
    if (sql.includes("UPDATE afterhours.companion_budget_buckets")) {
      for (const key of v[0]) {
        const b = this.buckets.get(key);
        b.reserved_microusd += v[1];
        b.spent_microusd += v[2] ?? 0;
        b.nights += v[3] ?? 0;
      }
      return { rows: [] };
    }
    if (sql.includes("UPDATE afterhours.companion_usage")) {
      Object.assign(this.usage.get(v[0]), {
        status: v[1],
        cost_microusd: v[2],
      });
      return { rows: [] };
    }
    throw Error("Unexpected query " + sql);
  }
}
test("one job reserves once; ambiguous failure retains hard cap and settles once", async () => {
  const c = new Ledger();
  const input = {
    profileId: "p",
    roomId: "r",
    nightId: "n",
    jobKey: "job",
    model: "claude-sonnet-5-5",
    purpose: "chat",
    inputTokenBound: 1000,
    maxTokens: 200,
    secret: "test-only",
    now: new Date("2026-12-05T10:00:00Z"),
  };
  const first = await reserveBudget(c, input),
    again = await reserveBudget(c, input);
  expect(again.reused).toBe(true);
  expect(c.usage.size).toBe(1);
  expect(first.buckets.join(" ")).not.toContain("profile:p");
  await settleBudget(c, first, {}, { uncertain: true });
  const held = first.buckets.map(
    (key: string) => c.buckets.get(key).reserved_microusd,
  );
  expect(held).toEqual([4500, 4500, 4500]);
  await settleBudget(c, first, { input_tokens: 100, output_tokens: 10 });
  expect(
    first.buckets.map((key: string) => c.buckets.get(key).spent_microusd),
  ).toEqual([300, 300, 300]);
  await settleBudget(c, first, { input_tokens: 100, output_tokens: 10 });
  expect(
    first.buckets.map((key: string) => c.buckets.get(key).spent_microusd),
  ).toEqual([300, 300, 300]);
});
test("caps reject before inserting a paid job", async () => {
  const c = new Ledger();
  await expect(
    reserveBudget(c, {
      profileId: "p",
      roomId: "r",
      nightId: "n",
      jobKey: "job",
      model: "claude-sonnet-5-5",
      purpose: "chat",
      inputTokenBound: 300000,
      maxTokens: 100000,
      secret: "test",
      limits: { nightMicrousd: 1 },
    }),
  ).rejects.toMatchObject({ code: "companion_limit" });
  expect(c.usage.size).toBe(0);
});
test("daily night count increments once per night, not per message", async () => {
  const c = new Ledger(),
    base = {
      profileId: "p",
      roomId: "r",
      model: "claude-haiku-5-5",
      purpose: "game",
      inputTokenBound: 100,
      maxTokens: 100,
      secret: "test",
      now: new Date("2026-12-05"),
    };
  for (let i = 0; i < 3; i++)
    await reserveBudget(c, {
      ...base,
      nightId: "night" + i,
      jobKey: "job" + i,
    });
  await reserveBudget(c, {
    ...base,
    nightId: "night2",
    jobKey: "another-message",
  });
  await expect(
    reserveBudget(c, { ...base, nightId: "night3", jobKey: "job3" }),
  ).rejects.toMatchObject({ code: "companion_limit" });
  expect(
    [...c.buckets.values()].find((b) => b.key.startsWith("day:")).nights,
  ).toBe(3);
});
test("daily cards have no room FK and never consume a game-night allowance", async () => {
  const c = new Ledger();
  const r = await reserveBudget(c, {
    profileId: "p",
    roomId: null,
    nightId: "card",
    jobKey: "daily",
    model: "claude-haiku-5-5",
    purpose: "daily",
    inputTokenBound: 100,
    maxTokens: 100,
    secret: "test",
  });
  expect(r.reused).toBe(false);
  expect([...c.buckets.values()].every((b) => b.nights === 0)).toBe(true);
  expect([...c.usage.values()][0].room_id).toBeNull();
});

// Transactional advisory-lock simulation: independent clients share the ledger,
// but only SQL advisory lock statements serialize callers, as PostgreSQL does.
class ConcurrentLedger extends Ledger {
  locks = new Map<string, Promise<void>>();
  async transaction<T>(fn: (client: any) => Promise<T>): Promise<T> {
    const releases: (() => void)[] = [];
    const held = new Set<string>();
    const client = {
      query: async (sql: string, args: any[] = []) => {
        if (sql.includes("pg_advisory_xact_lock")) {
          const key = args[0];
          if (held.has(key)) return { rows: [] };
          held.add(key);
          const previous = this.locks.get(key) ?? Promise.resolve();
          let release!: () => void;
          const next = new Promise<void>((resolve) => {
            release = resolve;
          });
          this.locks.set(
            key,
            previous.then(() => next),
          );
          await previous;
          releases.push(release);
          return { rows: [] };
        }
        const result = await this.query(sql, args);
        return { ...result, rows: result.rows.map((r: any) => ({ ...r })) };
      },
    };
    try {
      return await fn(client);
    } finally {
      for (const release of releases.reverse()) release();
    }
  }
}
const sharedNightInput = {
  roomId: "group-room",
  nightId: "group-night",
  model: "claude-sonnet-5-5",
  purpose: "chat",
  inputTokenBound: 1000,
  maxTokens: 200,
  secret: "test",
  now: new Date("2026-12-05"),
  limits: { nightMicrousd: 5000 },
};

test("two group players share one room-night cap even when requests race", async () => {
  const ledger = new ConcurrentLedger();
  const results = await Promise.allSettled(
    ["host", "guest"].map((profileId) =>
      ledger.transaction((c) =>
        reserveBudget(c, {
          ...sharedNightInput,
          profileId,
          jobKey: "call-" + profileId,
        }),
      ),
    ),
  );
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  const denied = results.find(
    (r) => r.status === "rejected",
  ) as PromiseRejectedResult;
  expect(denied.reason.code).toBe("companion_limit");
  expect(ledger.usage.size).toBe(1);
  expect(
    [...ledger.buckets.values()].filter((b) => b.key.startsWith("night:")),
  ).toHaveLength(1);
});

test("concurrent retries reserve once while each new group player counts their own night", async () => {
  const ledger = new ConcurrentLedger();
  const first = {
    ...sharedNightInput,
    limits: { nightMicrousd: 50000 },
    profileId: "host",
    jobKey: "same-job",
  };
  const retries = await Promise.all(
    [1, 2].map(() => ledger.transaction((c) => reserveBudget(c, first))),
  );
  expect(retries.filter((r) => !r.reused)).toHaveLength(1);
  await ledger.transaction((c) =>
    reserveBudget(c, { ...first, profileId: "guest", jobKey: "guest-call" }),
  );
  await ledger.transaction((c) =>
    reserveBudget(c, { ...first, profileId: "guest", jobKey: "guest-call-2" }),
  );
  expect(
    [...ledger.buckets.values()]
      .filter((b) => b.key.startsWith("day:"))
      .map((b) => b.nights),
  ).toEqual([1, 1]);
  expect(
    [...ledger.buckets.values()].filter((b) => b.key.startsWith("night:")),
  ).toHaveLength(1);
});
