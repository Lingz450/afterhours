import { test, expect } from "@playwright/test";
import { createCompanionHooks } from "../server/companion/engine.mjs";
test("daily crisis creates a durable content-free pause and cancels an older in-flight reply", async () => {
  const oldEnabled = process.env.AFTERHOURS_COMPANIONS_ENABLED,
    oldMock = process.env.AFTERHOURS_COMPANION_MOCK;
  process.env.AFTERHOURS_COMPANIONS_ENABLED = "true";
  process.env.AFTERHOURS_COMPANION_MOCK = "true";
  try {
    const actions: any[] = [
        {
          job_key: "old",
          kind: "daily-chat",
          status: "processing",
          payload: {},
        },
      ],
      writes: any[] = [];
    let latest = {
      id: "crisis-message",
      body: "I want to die. I cannot keep myself safe.",
    };
    const c = {
      query: async (sql: string, args: any[] = []) => {
        writes.push({ sql, args });
        if (
          sql.includes("FROM afterhours.profiles WHERE id=$1 AND is_companion")
        )
          return { rows: [{ id: "ai", companion_key: "mara" }] };
        if (sql.includes("FROM afterhours.companion_relationships"))
          return { rows: [{ memory_generation: 0 }] };
        if (sql.includes("FROM afterhours.daily_answers"))
          return { rows: [{ found: true }] };
        if (sql.includes("FROM afterhours.daily_messages"))
          return { rows: [latest] };
        if (
          sql.includes("FROM afterhours.companion_actions") &&
          sql.includes("kind='daily-pause'")
        )
          return { rows: actions.filter((a) => a.kind === "daily-pause") };
        if (sql.includes("INSERT INTO afterhours.companion_actions")) {
          const row = {
            companion_id: args[0],
            profile_id: args[1],
            night_id: args[2],
            kind: args[3],
            job_key: args[4],
            payload: args[5],
            status: sql.includes("'done'") ? "done" : "pending",
          };
          if (!actions.some((a) => a.job_key === row.job_key))
            actions.push(row);
        }
        if (
          sql.includes("UPDATE afterhours.companion_actions") &&
          sql.includes("status='cancelled'")
        )
          for (const a of actions)
            if (
              ["pending", "processing", "prepared"].includes(a.status) &&
              a.job_key !== args[2]
            )
              a.status = "cancelled";
        return { rows: [] };
      },
    };
    const hooks = createCompanionHooks({
      performAction: async () => {},
      membersFor: async () => [],
      snapshot: async () => ({}),
    });
    await hooks.queueDailyWork(
      c,
      { id: "card", first_id: "human", second_id: "ai" },
      { id: "human" },
    );
    expect(actions[0].status).toBe("cancelled");
    const marker = actions.find((a) => a.kind === "daily-pause");
    expect(marker).toMatchObject({ status: "done", payload: { pause: true } });
    expect(JSON.stringify(marker)).not.toContain("want to die");
    const safety = actions.find(
      (a) => a.kind === "daily-chat" && a.status === "pending",
    );
    expect(safety.payload.safety.pause).toBe(true);
    latest = {
      id: "later-message",
      body: "What did you think of the last card?",
    };
    await hooks.queueDailyWork(
      c,
      { id: "card", first_id: "human", second_id: "ai" },
      { id: "human" },
    );
    expect(
      actions.filter((a) => a.kind === "daily-chat" && a.status === "pending"),
    ).toHaveLength(1);
  } finally {
    if (oldEnabled === undefined)
      delete process.env.AFTERHOURS_COMPANIONS_ENABLED;
    else process.env.AFTERHOURS_COMPANIONS_ENABLED = oldEnabled;
    if (oldMock === undefined) delete process.env.AFTERHOURS_COMPANION_MOCK;
    else process.env.AFTERHOURS_COMPANION_MOCK = oldMock;
  }
});
