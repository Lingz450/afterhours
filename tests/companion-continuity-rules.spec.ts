import { test, expect } from "@playwright/test";
import { daily, attachCommunityApi } from "../server/community-api.mjs";
import { blockPair } from "../server/product-common.mjs";

const humanId = "00000000-0000-4000-8000-000000000001",
  aiId = "ae000000-0000-4000-8000-000000000003",
  cardId = "00000000-0000-4000-8000-000000000009";
const human = {
  id: humanId,
  auth_user_id: "human-auth",
  adult_confirmed_at: "2026-12-05",
  display_name: "Maya",
};
const ai = {
  id: aiId,
  auth_user_id: null,
  is_companion: true,
  companion_key: "tobi",
  adult_confirmed_at: "2026-12-05",
  display_name: "Tobi",
};
function fixture() {
  const card = {
    id: cardId,
    first_id: humanId,
    second_id: aiId,
    prompt: { id: "daily-1", options: ["a", "b", "c", "d"] },
    expires_at: new Date(Date.now() + 86400000),
  };
  const answers: any[] = [];
  const writes: any[] = [];
  const c = {
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      if (sql.startsWith("SELECT p.* FROM afterhours.profiles"))
        return { rows: [human, ai] };
      if (sql.startsWith("SELECT * FROM afterhours.regulars"))
        return {
          rows: [
            {
              first_id: humanId,
              second_id: aiId,
              daily_first: true,
              daily_second: true,
            },
          ],
        };
      if (sql.startsWith("SELECT * FROM afterhours.daily_cards"))
        return { rows: [card] };
      if (sql.startsWith("SELECT answer FROM afterhours.daily_answers"))
        return { rows: answers.filter((a) => a.profile_id === args[1]) };
      if (sql.startsWith("INSERT INTO afterhours.daily_answers")) {
        if (!answers.some((a) => a.profile_id === args[1]))
          answers.push({ profile_id: args[1], answer: args[2] });
        return { rows: [] };
      }
      if (
        sql.startsWith("SELECT profile_id,answer FROM afterhours.daily_answers")
      )
        return { rows: answers };
      return { rows: [] };
    },
  };
  return { c, card, answers, writes };
}

test("a companion's daily choice remains private until the human has answered", async () => {
  const f = fixture();
  const bot = await daily(
    {
      playerId: humanId,
      id: cardId,
      action: "answer",
      answer: { type: "choice", value: 2 },
    },
    f.c,
    ai,
  );
  expect(bot.card.choices).toEqual([]);
  const humanView = await daily(
    { playerId: aiId, id: cardId, action: "poll" },
    f.c,
    human,
  );
  expect(humanView.card.yourAnswer).toBeNull();
  expect(humanView.card.choices).toEqual([]);
  const revealed = await daily(
    {
      playerId: aiId,
      id: cardId,
      action: "answer",
      answer: { type: "choice", value: 0 },
    },
    f.c,
    human,
  );
  expect(revealed.card.revealed).toBe(true);
  expect(revealed.card.choices).toHaveLength(2);
  expect(revealed.card.peer).toMatchObject({
    isCompanion: true,
    companionKey: "tobi",
  });
});

test("daily work is queued under the transaction without invoking a model", async () => {
  const f = fixture();
  const queued: any[] = [];
  await daily({ playerId: aiId, id: cardId, action: "poll" }, f.c, human, {
    queueDailyWork: async (...args: any[]) => queued.push(args),
  });
  expect(queued).toHaveLength(1);
  expect(queued[0][1].id).toBe(cardId);
  expect(queued[0][2].id).toBe(humanId);
  await expect(
    daily(
      {
        playerId: aiId,
        id: cardId,
        action: "answer",
        answer: { type: "choice", value: 9 },
      },
      f.c,
      human,
    ),
  ).rejects.toThrow();
});

test("blocking an AI cancels only that human's relationship and work", async () => {
  const writes: any[] = [];
  const c = {
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      return {
        rows: sql.startsWith("SELECT * FROM afterhours.profiles") ? [ai] : [],
      };
    },
  };
  await blockPair(c, humanId, aiId);
  const relationship = writes.find((w) =>
    w.sql.includes("INSERT INTO afterhours.companion_relationships"),
  );
  expect(relationship.args).toEqual([humanId, "tobi"]);
  expect(
    writes.find((w) => w.sql.includes("UPDATE afterhours.companion_actions"))
      .args,
  ).toEqual([humanId, aiId]);
  expect(
    writes.some(
      (w) =>
        w.sql.includes("UPDATE afterhours.profiles") ||
        w.sql.includes("neon_auth"),
    ),
  ).toBe(false);
});

test("reporting a companion as underage records feedback without quarantining the shared persona", async () => {
  const routes = new Map<string, any>();
  const writes: any[] = [];
  const client = {
    release: () => {},
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      if (sql.includes("FROM afterhours.profiles WHERE auth_user_id"))
        return { rows: [human] };
      if (sql.includes("FROM afterhours.profiles WHERE id=$1 AND disabled_at"))
        return { rows: [ai] };
      if (sql.includes("SELECT count(*)")) return { rows: [{ n: 0 }] };
      return { rows: [] };
    },
  };
  const pool = { connect: async () => client };
  attachCommunityApi(
    {
      get: () => {},
      post: (path: string, handler: any) => routes.set(path, handler),
    },
    pool,
    {
      authenticate: async () => ({
        id: "human-auth",
        email: "maya@example.invalid",
      }),
    },
  );
  const output: any = {};
  const res = {
    status: (status: number) => {
      output.status = status;
      return res;
    },
    json: (body: any) => {
      output.body = body;
    },
  };
  const oldKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    await routes.get("/api/online/report")(
      {
        path: "/api/online/report",
        method: "POST",
        body: {
          playerId: aiId,
          reason: "underage",
          note: "AI feedback",
          block: false,
        },
      },
      res,
    );
  } finally {
    if (oldKey !== undefined) process.env.RESEND_API_KEY = oldKey;
  }
  expect(output.body).toMatchObject({ ok: true, reported: true });
  expect(
    writes.some((w) =>
      w.sql.startsWith("INSERT INTO afterhours.companion_feedback"),
    ),
  ).toBe(true);
  expect(
    writes.some(
      (w) =>
        w.sql.includes("safety_reports") ||
        w.sql.includes("UPDATE afterhours.profiles") ||
        w.sql.includes("mail_outbox"),
    ),
  ).toBe(false);
});

test("the community request releases its transaction before processing daily model work", async () => {
  const f = fixture();
  const routes = new Map<string, any>();
  let released = false,
    processed = false;
  const client = {
    release: () => {
      released = true;
    },
    query: async (sql: string, args: any[] = []) =>
      sql.includes("FROM afterhours.profiles WHERE auth_user_id")
        ? { rows: [human] }
        : f.c.query(sql, args),
  };
  const pool = { connect: async () => client };
  attachCommunityApi(
    {
      get: () => {},
      post: (path: string, handler: any) => routes.set(path, handler),
    },
    pool,
    {
      authenticate: async () => ({
        id: "human-auth",
        email: "maya@example.invalid",
      }),
      companionHooks: {
        queueDailyWork: async () => {},
        processDailyWork: async () => {
          expect(released).toBe(true);
          processed = true;
        },
      },
    },
  );
  const output: any = {};
  const res = {
    status: (status: number) => {
      output.status = status;
      return res;
    },
    json: (body: any) => {
      output.body = body;
    },
  };
  const oldKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    await routes.get("/api/online/daily")(
      {
        path: "/api/online/daily",
        method: "POST",
        body: { playerId: aiId, id: cardId, action: "poll" },
      },
      res,
    );
  } finally {
    if (oldKey !== undefined) process.env.RESEND_API_KEY = oldKey;
  }
  expect(processed).toBe(true);
  expect(output.body).toMatchObject({ ok: true, card: { id: cardId } });
  expect(output.body._companionDailyId).toBeUndefined();
});
