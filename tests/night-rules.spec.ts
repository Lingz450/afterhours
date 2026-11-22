import { test, expect } from "@playwright/test";
import {
  closingProjection,
  productProjection,
  nightAction,
  recordRound,
} from "../server/night-rounds.mjs";
import { freshChoice } from "../server/pair-draw.mjs";
import { event } from "../server/product-metrics.mjs";
import { calendarFile } from "../src/lib/calendar";
import { flushMail } from "../server/product-mail.mjs";
const ids = [
  "00000000-0000-4000-8000-000000000001",
  "00000000-0000-4000-8000-000000000002",
];
const members = ids.map((id) => ({ id }));
test("Last call never exposes the other text or voice before both answer", () => {
  const answer = {
    type: "voice",
    audio: "PRIVATE_AUDIO",
    mime: "audio/webm",
    duration: 20,
  };
  const rows = [{ profile_id: ids[0], answer }];
  expect(
    JSON.stringify(closingProjection(members, rows, ids[1])),
  ).not.toContain("PRIVATE_AUDIO");
  expect(closingProjection(members, rows, ids[0]).yourAnswer).toEqual(answer);
  const shown = closingProjection(
    members,
    [...rows, { profile_id: ids[1], answer: { type: "pass" } }],
    ids[1],
  );
  expect(shown.complete).toBe(true);
  expect(shown.choices).toHaveLength(2);
});
test("private proposals and a lone replay choice cannot leak through the room projection", () => {
  const room = {
    experience_version: 3,
    round_number: 4,
    extras: {
      rematch: { votes: [ids[0]] },
      moodProposal: {
        id: "new-proposal",
        heat: "bold",
        deep: false,
        votes: [ids[0]],
      },
      storyRequests: [{ id: "old", to: ids[1], round: 3, resolved: false }],
    },
  };
  const visible = productProjection(room, ids[1]);
  expect(visible.rematchYours).toBe(false);
  expect(visible.rematchRoomId).toBeNull();
  expect(visible.moodProposal).toEqual({
    id: "new-proposal",
    heat: "bold",
    deep: false,
    voted: false,
  });
  expect(visible.storyRequest).toBeNull();
  expect(visible).not.toHaveProperty("votes");
});
test("a stale mood approval is rejected and declining gives a five-round quiet period", async () => {
  const room: any = {
    experience_version: 3,
    status: "playing",
    round_number: 2,
    current_game: "rather",
    intensity: "chill",
    deep: false,
    extras: {
      moodProposal: {
        id: "current",
        heat: "afterdark",
        deep: true,
        votes: [ids[0]],
      },
    },
  };
  const c = { query: async () => ({ rows: [] }) };
  await expect(
    nightAction(
      c,
      room,
      members,
      { id: ids[1] },
      "mood-vote",
      { round: 2, proposalId: "old", yes: true },
      {},
    ),
  ).rejects.toMatchObject({ status: 409 });
  expect(room.intensity).toBe("chill");
  await nightAction(
    c,
    room,
    members,
    { id: ids[1] },
    "mood-vote",
    { round: 2, proposalId: "current", yes: false },
    {},
  );
  expect(room.extras.moodCooldown).toBe(7);
  expect(room.extras.moodProposal).toBeUndefined();
  await expect(
    nightAction(
      c,
      room,
      members,
      { id: ids[0] },
      "mood",
      { round: 2, heat: "bold", deep: false },
      {},
    ),
  ).rejects.toMatchObject({ status: 409 });
  await nightAction(
    c,
    room,
    members,
    { id: ids[1] },
    "mood",
    { round: 2, heat: "chill", deep: false },
    {},
  );
  expect(room.deep).toBe(false);
});
test("host skips and all-pass rounds never count as activation or appear as pass statistics", async () => {
  const calls: unknown[] = [];
  const c = {
    query: async (...args: unknown[]) => {
      calls.push(args);
      return { rows: [] };
    },
  };
  for (const skipped of [true, false]) {
    const room: any = {
      experience_version: 3,
      round_number: 1,
      current_game: "never",
      extras: {},
    };
    await recordRound(
      c,
      room,
      members,
      { complete: true },
      [{ answer: { type: "pass" } }, { answer: { type: "pass" } }],
      skipped,
    );
    expect(room.extras.recap).toBeUndefined();
  }
  expect(calls).toEqual([]);
});
test("content-free events drop arbitrary fields and hash their retry key", async () => {
  const writes: any[] = [];
  const c = {
    query: async (sql: string, args: unknown[]) => {
      writes.push({ sql, args });
      return { rows: [] };
    },
  };
  await event(c, "reaction_sent", "private-source-id", null, "random-night", {
    kind: "Ha",
    answer: "PRIVATE ANSWER",
    email: "person@example.invalid",
    roomId: "SECRET ROOM",
  });
  const row = writes.at(-1).args;
  expect(row[0]).toMatch(/^[a-f0-9]{64}$/);
  expect(row[0]).not.toContain("private-source-id");
  expect(row[4]).toEqual({ kind: "Ha" });
  expect(JSON.stringify(writes)).not.toContain("PRIVATE ANSWER");
});
test("freshness prefers an unseen question and then the oldest familiar one", () => {
  const history = {
    seen: new Map([
      ["old", { count: 1, last: 100 }],
      ["recent", { count: 1, last: 200 }],
      ["both", { count: 2, last: 1 }],
    ]),
  };
  expect(freshChoice([{ id: "old" }, { id: "fresh" }], history)?.id).toBe(
    "fresh",
  );
  expect(
    freshChoice([{ id: "old" }, { id: "recent" }, { id: "both" }], history)?.id,
  ).toBe("old");
});
test("calendar files escape titles, fold Unicode lines and never carry invitation data", () => {
  const ics = calendarFile({
    id: "neutral-calendar-id",
    title: "Game night; coffee, stories " + "🙂".repeat(30),
    startsAt: "2026-12-01T19:00:00.000Z",
  });
  expect(ics).toContain("DTSTART:20261201T190000Z");
  expect(ics).toContain("Game night\\; coffee\\, stories");
  expect(ics).toContain("URL:https://afterhours.casa/\r\n");
  expect(ics).not.toContain("?");
  for (const line of ics.split("\r\n"))
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});
test("an alert uses a generic body, an opaque unsubscribe token and provider idempotency", async () => {
  const oldKey = process.env.RESEND_API_KEY,
    oldSecret = process.env.NEON_AUTH_COOKIE_SECRET;
  process.env.RESEND_API_KEY = "unit-test-key";
  process.env.NEON_AUTH_COOKIE_SECRET = "unit-test-secret";
  const sent: any[] = [];
  const row = {
    id: "outbox-id",
    recipient_id: ids[0],
    peer_id: ids[1],
    kind: "nudge",
    source_key: "nudge:00000000-0000-4000-8000-000000000010",
    status: "pending",
    due_at: new Date(),
  };
  const c = {
    release() {},
    query: async (sql: string) => {
      if (sql.includes("pg_try_advisory")) return { rows: [{ locked: true }] };
      if (sql.includes("SELECT 1 FROM afterhours.profiles"))
        return { rows: [{}] };
      if (sql.includes("status='pending' AND attempts")) return { rows: [row] };
      if (sql.includes("SELECT u.email"))
        return {
          rows: [
            {
              email: "recipient@example.invalid",
              preferences: { emailAlerts: true },
              enabled: true,
            },
          ],
        };
      if (sql.includes("SELECT * FROM afterhours.regulars"))
        return { rows: [{}] };
      if (sql.includes("SELECT 1 FROM afterhours.play_requests"))
        return { rows: [{}] };
      if (sql.includes("SELECT count(*)")) return { rows: [{ n: 0 }] };
      return { rows: [] };
    },
  };
  try {
    await flushMail(
      { connect: async () => c },
      {
        send: async (url: string, options: any) => {
          sent.push({ url, ...options });
          return { ok: true, json: async () => ({ id: "provider-id" }) };
        },
      },
    );
    expect(sent).toHaveLength(1);
    const payload = JSON.parse(sent[0].body);
    expect(payload.subject).toBe("You have a nudge");
    expect(payload.to).toEqual(["recipient@example.invalid"]);
    expect(payload.text).not.toContain(ids[0]);
    expect(payload.text).not.toContain("After dark");
    expect(payload.text).not.toContain("Ada");
    expect(payload.text).not.toContain("invite=");
    expect(sent[0].headers["Idempotency-Key"]).toBe("outbox-id");
    expect(payload.headers["List-Unsubscribe-Post"]).toBe(
      "List-Unsubscribe=One-Click",
    );
  } finally {
    if (oldKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = oldKey;
    if (oldSecret === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET;
    else process.env.NEON_AUTH_COOKIE_SECRET = oldSecret;
  }
});
