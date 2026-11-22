import { test, expect, type APIRequestContext } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { parse } from "dotenv";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
const fixturePath =
  process.env.AFTERHOURS_ONLINE_FIXTURES ?? ".env.online-fixtures.local";
const fixtures = existsSync(fixturePath)
  ? JSON.parse(readFileSync(fixturePath, "utf8"))
  : [];
const base = process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173";
const contexts: APIRequestContext[] = [],
  tokens: string[] = [],
  ids: string[] = [],
  rooms: string[] = [],
  reportIds: string[] = [];
let pool: Pool;
let savedProfiles: Record<string, unknown>[] = [];
let savedDiscovery: Record<string, unknown>[] = [];
let savedPairCards: Record<string, unknown>[] = [];
let savedRegulars: Record<string, unknown>[] = [];
let savedBlocks: Record<string, unknown>[] = [];
const savedHistory: Record<string, Record<string, unknown>[]> = {};
let nightId = "";
test.describe.configure({ mode: "serial" });
test.setTimeout(240000);
async function api(i: number, path: string, body?: unknown, status = 200) {
  const r = await contexts[i][body === undefined ? "get" : "post"](path, {
    ...(body === undefined ? {} : { data: body }),
    headers: {
      Authorization: `Bearer ${tokens[i]}`,
      Origin: base,
      "X-Afterhours-Edition": "3",
      "X-Afterhours-Games": "bothsides",
    },
  });
  expect(r.status(), `${path} expected ${status}, received ${r.status()}`).toBe(
    status,
  );
  return r.json();
}
const room = (
  i: number,
  id: string,
  action: string,
  input: unknown = {},
  status = 200,
) => api(i, "/api/online/room", { roomId: id, action, input }, status);
const community = (i: number, body?: unknown, status = 200) =>
  api(i, "/api/online/community", body, status);
const plan = {
  mode: "mix",
  heat: "chill",
  deep: false,
  rounds: 8,
  edition: 3,
  preset: "first-deal",
};
test.beforeAll(async ({ playwright }) => {
  test.skip(
    fixtures.length < 3 ||
      !["127.0.0.1", "localhost"].includes(new URL(base).hostname),
    "Reserved local development fixtures required.",
  );
  expect(
    fixtures
      .slice(0, 3)
      .every((f: { email: string }) => f.email.endsWith("@example.invalid")),
  ).toBe(true);
  const env = parse(readFileSync(".env"));
  expect(new URL(env.DIRECT_DATABASE_URL).hostname).toMatch(
    /^ep-noisy-leaf-b94jh74e(?:-pooler)?\./,
  );
  pool = new Pool({
    connectionString: env.DIRECT_DATABASE_URL.replace(
      /sslmode=require\b/,
      "sslmode=verify-full",
    ),
  });
  pool.on("error", () => {});
  for (let i = 0; i < 3; i++) {
    contexts[i] = await playwright.request.newContext({
      baseURL: base,
      maxRetries: 2,
    });
    expect(
      (
        await contexts[i].post("/api/auth/sign-in/email", {
          data: fixtures[i],
          headers: { Origin: base },
        })
      ).ok(),
    ).toBe(true);
    tokens[i] = (await (await contexts[i].get("/api/auth/token")).json()).token;
    ids[i] = (await api(i, "/api/online/account")).profile.id;
  }
  savedProfiles = (
    await pool.query(
      "SELECT id,preferences,discovery_consent_at,review_hold,disabled_at FROM afterhours.profiles WHERE id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  for (const table of ["played_cards", "played_connection_cards"]) {
    savedHistory[table] = (
      await pool.query(
        `SELECT * FROM afterhours.${table} WHERE profile_id=ANY($1::uuid[])`,
        [ids],
      )
    ).rows;
  }
  savedDiscovery = (
    await pool.query(
      "SELECT * FROM afterhours.player_discovery WHERE profile_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  savedPairCards = (
    await pool.query(
      "SELECT * FROM afterhours.pair_cards WHERE first_id=ANY($1::uuid[]) AND second_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  savedRegulars = (
    await pool.query(
      "SELECT * FROM afterhours.regulars WHERE first_id=ANY($1::uuid[]) AND second_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  savedBlocks = (
    await pool.query(
      "SELECT * FROM afterhours.player_blocks WHERE blocker_id=ANY($1::uuid[]) AND blocked_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  await pool.query(
    "DELETE FROM afterhours.player_blocks WHERE blocker_id=ANY($1::uuid[]) AND blocked_id=ANY($1::uuid[])",
    [ids],
  );
  await pool.query(
    "DELETE FROM afterhours.pair_cards WHERE first_id=ANY($1::uuid[]) AND second_id=ANY($1::uuid[])",
    [ids],
  );
  await pool.query(
    "DELETE FROM afterhours.regulars WHERE first_id=ANY($1::uuid[]) AND second_id=ANY($1::uuid[])",
    [ids],
  );
});
test.afterAll(async () => {
  test.setTimeout(180000);
  if (pool && ids.length === 3) {
    for (const table of ["played_cards", "played_connection_cards"]) {
      if (!savedHistory[table]) continue;
      await pool.query(
        `DELETE FROM afterhours.${table} WHERE profile_id=ANY($1::uuid[])`,
        [ids],
      );
      if (savedHistory[table].length)
        await pool.query(
          `INSERT INTO afterhours.${table} SELECT * FROM jsonb_populate_recordset(NULL::afterhours.${table},$1::jsonb)`,
          [JSON.stringify(savedHistory[table])],
        );
    }
    await pool.query(
      "UPDATE afterhours.profiles SET review_hold=false,disabled_at=NULL WHERE id=ANY($1::uuid[])",
      [ids],
    );
    await pool.query(
      "DELETE FROM afterhours.safety_reports WHERE id=ANY($1::uuid[])",
      [reportIds],
    );
    await pool.query(
      "DELETE FROM afterhours.online_rooms WHERE id=ANY($1::uuid[]) AND host_profile_id=ANY($2::uuid[])",
      [rooms, ids],
    );
    await pool.query("DELETE FROM afterhours.nights WHERE id=$1", [
      nightId || "00000000-0000-0000-0000-000000000000",
    ]);
    for (const table of ["regulars", "pair_cards", "daily_cards"])
      await pool.query(
        `DELETE FROM afterhours.${table} WHERE first_id=ANY($1::uuid[]) AND second_id=ANY($1::uuid[])`,
        [ids],
      );
    await pool.query(
      "DELETE FROM afterhours.scheduled_nights WHERE sender_id=ANY($1::uuid[]) AND recipient_id=ANY($1::uuid[])",
      [ids],
    );
    await pool.query(
      "DELETE FROM afterhours.player_blocks WHERE blocker_id=ANY($1::uuid[]) AND blocked_id=ANY($1::uuid[])",
      [ids],
    );
    for (const row of savedBlocks)
      await pool.query(
        "INSERT INTO afterhours.player_blocks(blocker_id,blocked_id,created_at) VALUES($1,$2,$3)",
        [row.blocker_id, row.blocked_id, row.created_at],
      );
    for (const row of savedPairCards)
      await pool.query(
        "INSERT INTO afterhours.pair_cards(first_id,second_id,card_id,played_at) VALUES($1,$2,$3,$4)",
        [row.first_id, row.second_id, row.card_id, row.played_at],
      );
    for (const r of savedRegulars)
      await pool.query(
        "INSERT INTO afterhours.regulars(first_id,second_id,plan,recap,last_played_at,created_at,daily_first,daily_second) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
        [
          r.first_id,
          r.second_id,
          r.plan,
          r.recap,
          r.last_played_at,
          r.created_at,
          r.daily_first,
          r.daily_second,
        ],
      );
    await pool.query(
      "DELETE FROM afterhours.player_discovery WHERE profile_id=ANY($1::uuid[])",
      [ids],
    );
    for (const d of savedDiscovery)
      await pool.query(
        "INSERT INTO afterhours.player_discovery(profile_id,discoverable,seen_at,updated_at,available_until,plan) VALUES($1,$2,$3,$4,$5,$6)",
        [
          d.profile_id,
          d.discoverable,
          d.seen_at,
          d.updated_at,
          d.available_until,
          d.plan,
        ],
      );
    for (const p of savedProfiles)
      await pool.query(
        "UPDATE afterhours.profiles SET preferences=$2,discovery_consent_at=$3,review_hold=$4,disabled_at=$5 WHERE id=$1",
        [
          p.id,
          p.preferences,
          p.discovery_consent_at,
          p.review_hold,
          p.disabled_at,
        ],
      );
  }
  for (const c of contexts) await c.dispose();
  await pool?.end();
});
test("First Deal has a private opener, safe reactions, Last call, mutual Regulars and one retry-safe rematch", async ({
  browser,
}) => {
  const made = await api(0, "/api/online/room", {
    action: "create",
    input: plan,
  });
  const id = made.room.id;
  rooms.push(id);
  expect(made.room.heat).toBe("chill");
  expect(made.room.rounds).toBe(8);
  expect(made.room.deep).toBe(false);
  const preview = await contexts[2].post("/api/invitation", {
    data: { roomId: id, invite: made.invite },
  });
  expect(preview.ok()).toBe(true);
  expect((await preview.json()).plan).toMatchObject({
    mode: "mix",
    heat: "chill",
    rounds: 8,
  });
  expect(
    (
      await pool.query(
        "SELECT * FROM afterhours.online_members WHERE room_id=$1",
        [id],
      )
    ).rows,
  ).toHaveLength(1);
  await api(1, "/api/online/room", {
    action: "join",
    roomId: id,
    invite: made.invite,
  });
  let state = (await room(0, id, "start")).room;
  expect(state.game).toBe("rather");
  nightId = state.product.nightId;
  await room(0, id, "answer", {
    round: 1,
    answer: { type: "choice", value: 0 },
  });
  const hidden = (await room(1, id, "poll")).room;
  expect(hidden.choices).toEqual([]);
  expect(hidden.yourAnswer).toBeNull();
  state = (
    await room(1, id, "answer", {
      round: 1,
      answer: { type: "choice", value: 1 },
    })
  ).room;
  expect(state.phase).toBe("reveal");
  expect(state.choices).toHaveLength(2);
  const liveContexts = await Promise.all(
    [0, 1].map(async (i) =>
      browser.newContext({
        storageState: await contexts[i].storageState(),
        viewport: { width: i ? 1440 : 390, height: 900 },
      }),
    ),
  );
  try {
    const pages = await Promise.all(liveContexts.map((c) => c.newPage()));
    const faults: string[] = [];
    for (const p of pages) p.on("pageerror", (e) => faults.push(e.message));
    await Promise.all(pages.map((p) => p.goto(`${base}/?online=${id}`)));
    for (const p of pages) {
      await expect(p.locator(".online-reveal")).toBeVisible({ timeout: 20000 });
      await expect(
        p.getByRole("button", { name: "Tell me more", exact: true }),
      ).toBeVisible();
    }
    await liveContexts[0].setOffline(true);
    await liveContexts[0].setOffline(false);
    await expect(pages[0].locator(".online-reveal")).toBeVisible();
    expect(faults).toEqual([]);
  } finally {
    await Promise.all(liveContexts.map((c) => c.close()));
  }
  await room(0, id, "reaction", { round: 1, kind: "Tell me more" });
  await room(0, id, "reaction", { round: 1, kind: "Tell me more" });
  state = (await room(1, id, "poll")).room;
  expect(
    state.messages.filter(
      (m: { reaction: string }) => m.reaction === "Tell me more",
    ),
  ).toHaveLength(1);
  expect(state.product.storyRequest).toBeTruthy();
  await room(1, id, "story-response", {
    round: 1,
    id: state.product.storyRequest.id,
    choice: "pass",
  });
  await room(0, id, "follow-up", { round: 1 });
  expect((await room(0, id, "poll")).room.product.followUp).toBe(true);
  await room(0, id, "ready", { round: 1 });
  state = (await room(1, id, "ready", { round: 1 })).room;
  expect(state.round).toBe(2);
  expect(state.game).toBe("never");
  for (let roundNo = 2; roundNo < 8; roundNo++)
    state = (await room(0, id, "skip", { round: roundNo })).room;
  expect(state.game).toBe("lastcall");
  const secret = "PRIVATE CLOSING WORDS";
  await room(0, id, "lastcall-answer", {
    round: 8,
    answer: { type: "done", text: secret },
  });
  expect(JSON.stringify((await room(1, id, "poll")).room)).not.toContain(
    secret,
  );
  state = (
    await room(1, id, "lastcall-answer", {
      round: 8,
      answer: { type: "done", text: "A good story." },
    })
  ).room;
  expect(state.choices).toHaveLength(2);
  state = (await room(0, id, "next", { round: 8 })).room;
  expect(state.phase).toBe("finished");
  expect(state.product.recap.rounds).toBe(1);
  expect(state.product.recap).not.toHaveProperty("passes");
  await community(0, { action: "regular-choice", nightId, yes: true });
  let other = await community(1);
  expect(other.regulars).toEqual([]);
  expect(
    other.nights.find((n: { id: string }) => n.id === nightId).yourChoice,
  ).toBeNull();
  await community(1, { action: "regular-choice", nightId, yes: true });
  expect(
    (await community(0)).regulars.some(
      (r: { player: { id: string } }) => r.player.id === ids[1],
    ),
  ).toBe(true);
  await room(0, id, "rematch", { yes: true });
  const before = (await room(1, id, "poll")).room.product;
  expect(before.rematchYours).toBe(false);
  expect(before.rematchRoomId).toBeNull();
  const results = await Promise.all([
    room(1, id, "rematch", { yes: true }),
    room(1, id, "rematch", { yes: true }),
  ]);
  const next = results[0].room.product.rematchRoomId;
  expect(next).toBeTruthy();
  expect(results[1].room.product.rematchRoomId).toBe(next);
  rooms.push(next);
  expect(
    (
      await pool.query(
        "SELECT profile_id FROM afterhours.online_members WHERE room_id=$1",
        [next],
      )
    ).rows,
  ).toHaveLength(2);
  await room(0, next, "leave");
});
test("continuing in the same room preserves seats and chat but starts a private fresh night", async () => {
  const made = await api(0, "/api/online/room", {
    action: "create",
    input: { ...plan, preset: "custom", mode: "bothsides" },
  });
  const id = made.room.id;
  rooms.push(id);
  await api(1, "/api/online/room", {
    action: "join",
    roomId: id,
    invite: made.invite,
  });
  await room(0, id, "send", {
    id: randomUUID(),
    type: "text",
    text: "Keep our conversation.",
  });
  const previousNight = made.room.product.nightId;
  // Only this reserved development fixture room is changed. Simulate a finished night
  // with stale private state to exercise the actual continuation endpoint.
  await pool.query(
    "UPDATE afterhours.online_rooms SET status='finished',round_number=8,current_game='lastcall',extras=$2 WHERE id=$1 AND host_profile_id=$3",
    [
      id,
      {
        recorded: [1, 2, 8],
        reveal: { round: 1, at: Date.now() },
        rematch: { votes: [ids[0]] },
        reactions: ["old"],
        recap: { rounds: 7, games: ["rather"] },
      },
      ids[0],
    ],
  );
  await pool.query(
    "INSERT INTO afterhours.online_answers(room_id,round_number,profile_id,answer) VALUES($1,1,$2,$3)",
    [id, ids[0], { type: "done", text: "PRIVATE PREVIOUS NIGHT" }],
  );
  const next = (
    await room(0, id, "continue", {
      mode: "bothsides",
      heat: "chill",
      deep: false,
      rounds: 8,
      edition: 3,
    })
  ).room;
  expect(next.id).toBe(id);
  expect(next.phase).toBe("waiting");
  expect(next.members).toHaveLength(2);
  expect(next.product.nightId).not.toBe(previousNight);
  expect(next.product.recap.rounds).toBe(0);
  expect(next.product.rematchYours).toBe(false);
  expect(
    next.messages.some(
      (m: { text: string }) => m.text === "Keep our conversation.",
    ),
  ).toBe(true);
  expect(JSON.stringify(next)).not.toContain("PRIVATE PREVIOUS NIGHT");
  const started = (await room(0, id, "start")).room;
  expect(started.game).toBe("bothsides");
  expect(started.choices).toEqual([]);
  expect(started.yourAnswer).toBeNull();
  await room(0, id, "leave");
});

test("daily choices stay private, scheduling needs agreement and the clock, and metrics reject non-reviewers", async () => {
  await community(0, { action: "daily-opt", playerId: ids[1], enabled: true });
  await api(0, "/api/online/daily", { action: "poll", playerId: ids[1] }, 409);
  await community(1, { action: "daily-opt", playerId: ids[0], enabled: true });
  const daily = (
    await api(0, "/api/online/daily", { action: "poll", playerId: ids[1] })
  ).card;
  await api(0, "/api/online/daily", {
    action: "answer",
    playerId: ids[1],
    id: daily.id,
    answer: { type: "choice", value: 2 },
  });
  const hidden = (
    await api(1, "/api/online/daily", { action: "poll", playerId: ids[0] })
  ).card;
  expect(hidden.choices).toEqual([]);
  expect(hidden.yourAnswer).toBeNull();
  const shown = (
    await api(1, "/api/online/daily", {
      action: "answer",
      playerId: ids[0],
      id: daily.id,
      answer: { type: "choice", value: 1 },
    })
  ).card;
  expect(shown.revealed).toBe(true);
  expect(shown.choices).toHaveLength(2);
  await api(0, "/api/online/daily", {
    action: "message",
    playerId: ids[1],
    id: daily.id,
    clientId: crypto.randomUUID(),
    text: "A temporary daily conversation.",
  });
  expect(
    (await api(1, "/api/online/daily", { action: "poll", playerId: ids[0] }))
      .card.messages,
  ).toHaveLength(1);
  const scheduled = await community(0, {
    action: "schedule",
    playerId: ids[1],
    startsAt: new Date(Date.now() + 5 * 60000).toISOString(),
    title: "Game night",
    plan,
    reminder: false,
  });
  const s = scheduled.scheduled.find(
    (n: { title: string }) => n.title === "Game night",
  );
  await community(0, { action: "schedule-open", id: s.id }, 409);
  await community(1, { action: "schedule-accept", id: s.id });
  await community(1, { action: "schedule-open", id: s.id }, 409);
  await pool.query(
    "UPDATE afterhours.scheduled_nights SET starts_at=now()-interval '1 minute' WHERE id=$1 AND sender_id=$2",
    [s.id, ids[0]],
  );
  const opened = await Promise.all([
    community(0, { action: "schedule-open", id: s.id }),
    community(1, { action: "schedule-open", id: s.id }),
  ]);
  expect(opened[0].roomId).toBe(opened[1].roomId);
  rooms.push(opened[0].roomId);
  await room(0, opened[0].roomId, "leave");
  await api(1, "/api/online/metrics", undefined, 403);
  const measured = await api(0, "/api/online/metrics");
  expect(measured.metrics.activation).toHaveProperty("mature");
  expect(JSON.stringify(measured)).not.toContain("PRIVATE CLOSING WORDS");
});
test("discovery is opt-in and age reports quarantine profiles behind a private reviewer queue", async () => {
  await api(1, "/api/online/discovery", {
    action: "visibility",
    visible: false,
  });
  expect(
    (await api(0, "/api/online/players")).players.some(
      (p: { id: string }) => p.id === ids[1],
    ),
  ).toBe(false);
  await api(
    2,
    "/api/online/discovery",
    { action: "nudge", playerId: ids[1], config: plan },
    404,
  );
  await api(1, "/api/online/discovery", {
    action: "visibility",
    visible: true,
  });
  await api(1, "/api/online/discovery", {
    action: "availability",
    minutes: 30,
    config: plan,
  });
  const listed = (await api(0, "/api/online/players")).players.find(
    (p: { id: string }) => p.id === ids[1],
  );
  expect(listed.availableUntil).toBeTruthy();
  expect(listed.plan.heat).toBe("chill");
  await pool.query(
    "UPDATE afterhours.player_discovery SET seen_at=now()-interval '1 minute' WHERE profile_id=$1",
    [ids[1]],
  );
  expect(
    (await api(0, "/api/online/players")).players.find(
      (p: { id: string }) => p.id === ids[1],
    ).availableUntil,
  ).toBeNull();
  await api(1, "/api/online/report", {
    playerId: ids[2],
    reason: "underage",
    note: "Reserved development safety check.",
    includeMessages: false,
    block: true,
  });
  await api(2, "/api/online/account", undefined, 403);
  await api(1, "/api/online/review", undefined, 403);
  const reviews = (await api(0, "/api/online/review")).reports;
  const r = reviews.find(
    (r: { target_id: string; note: string }) =>
      r.target_id === ids[2] && r.note === "Reserved development safety check.",
  );
  expect(r).toBeTruthy();
  reportIds.push(r.id);
  await api(0, "/api/online/review", { id: r.id, action: "dismiss" });
  await api(2, "/api/online/account");
  await api(0, "/api/online/discovery", { action: "block", playerId: ids[1] });
  expect(
    (await community(0)).regulars.some(
      (r: { player: { id: string } }) => r.player.id === ids[1],
    ),
  ).toBe(false);
  await api(0, "/api/online/daily", { action: "poll", playerId: ids[1] }, 404);
});
