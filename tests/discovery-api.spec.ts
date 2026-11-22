import { test, expect, type APIRequestContext } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { parse } from "dotenv";
import { Pool } from "pg";

const fixturePath =
  process.env.AFTERHOURS_ONLINE_FIXTURES ?? ".env.online-fixtures.local";
const fixtures: { email: string; password: string }[] = existsSync(fixturePath)
  ? JSON.parse(readFileSync(fixturePath, "utf8"))
  : [];
const base = process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173";
const contexts: APIRequestContext[] = [];
const tokens: string[] = [];
const ids: string[] = [];
const roomIds: string[] = [];
const saved: Record<string, Record<string, unknown>[]> = {};
let pool: Pool;
const tables = ["player_discovery", "player_blocks", "play_requests"];
const pairWhere = "sender_id=ANY($1::uuid[]) AND recipient_id=ANY($1::uuid[])";
test.describe.configure({ mode: "serial" });
test.setTimeout(180000);

async function post(i: number, body: unknown, status = 200) {
  const response = await contexts[i].post("/api/online/discovery", {
    data: body,
    headers: {
      Authorization: `Bearer ${tokens[i]}`,
      Origin: base,
      "X-Afterhours-Edition": "3",
      "X-Afterhours-Games": "bothsides",
    },
  });
  expect(response.status()).toBe(status);
  return response.json();
}
async function state(i: number) {
  const response = await contexts[i].get("/api/online/discovery", {
    headers: { Authorization: `Bearer ${tokens[i]}` },
  });
  expect(response.status()).toBe(200);
  return response.json();
}
async function players(i: number, online = false) {
  const response = await contexts[i].get(
    `/api/online/players?online=${online}`,
    { headers: { Authorization: `Bearer ${tokens[i]}` } },
  );
  expect(response.status()).toBe(200);
  return (await response.json()).players as {
    id: string;
    online: boolean;
    busy: boolean;
  }[];
}
async function room(i: number, body: unknown, status = 200) {
  const response = await contexts[i].post("/api/online/room", {
    data: body,
    headers: {
      Authorization: `Bearer ${tokens[i]}`,
      Origin: base,
      "X-Afterhours-Edition": "3",
      "X-Afterhours-Games": "bothsides",
    },
  });
  expect(response.status()).toBe(status);
  return response.json();
}
const config = { mode: "mix", heat: "chill", deep: false, rounds: 8 };
async function visible() {
  for (let i = 0; i < 3; i++)
    await post(i, { action: "visibility", visible: true });
}
async function clearTestChanges() {
  if (!pool || ids.length !== 3) return;
  await pool.query(`DELETE FROM afterhours.play_requests WHERE ${pairWhere}`, [
    ids,
  ]);
  await pool.query(
    "DELETE FROM afterhours.player_blocks WHERE blocker_id=ANY($1::uuid[]) AND blocked_id=ANY($1::uuid[])",
    [ids],
  );
  await pool.query(
    "DELETE FROM afterhours.player_discovery WHERE profile_id=ANY($1::uuid[])",
    [ids],
  );
  await pool.query(
    "DELETE FROM afterhours.online_rooms WHERE id=ANY($1::uuid[]) AND host_profile_id=ANY($2::uuid[])",
    [roomIds, ids],
  );
  roomIds.length = 0;
}
test.beforeAll(async ({ playwright }) => {
  test.skip(
    fixtures.length < 3 ||
      !["127.0.0.1", "localhost"].includes(new URL(base).hostname),
    "Reserved development fixtures and a local server are required.",
  );
  expect(
    fixtures
      .slice(0, 3)
      .every((user) => user.email.endsWith("@example.invalid")),
  ).toBe(true);
  const env = parse(readFileSync(".env"));
  const direct = env.DIRECT_DATABASE_URL;
  // Refuse production even if a caller accidentally supplies production fixtures.
  expect(new URL(direct).hostname).toMatch(
    /^ep-noisy-leaf-b94jh74e(?:-pooler)?\./,
  );
  pool = new Pool({
    connectionString: direct.replace(
      /sslmode=require\b/,
      "sslmode=verify-full",
    ),
  });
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
    const account = await (
      await contexts[i].get("/api/online/account", {
        headers: { Authorization: `Bearer ${tokens[i]}` },
      })
    ).json();
    expect(account.adultConfirmed).toBe(true);
    ids[i] = account.profile.id;
  }
  saved.player_discovery = (
    await pool.query(
      "SELECT * FROM afterhours.player_discovery WHERE profile_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  saved.player_blocks = (
    await pool.query(
      "SELECT * FROM afterhours.player_blocks WHERE blocker_id=ANY($1::uuid[]) AND blocked_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  saved.play_requests = (
    await pool.query(
      `SELECT * FROM afterhours.play_requests WHERE ${pairWhere}`,
      [ids],
    )
  ).rows;
});
test.beforeEach(async () => {
  await clearTestChanges();
  // An interrupted browser run can leave its reserved fixture table polling.
  // Close only fixture-owned tables with no non-fixture seats in the guarded
  // development database, so unrelated users and their history are untouched.
  await pool.query(
    "UPDATE afterhours.online_rooms r SET status='closed',revision=revision+1 WHERE host_profile_id=ANY($1::uuid[]) AND status IN('waiting','playing') AND NOT EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND NOT(m.profile_id=ANY($1::uuid[])))",
    [ids],
  );
});
test.afterAll(async () => {
  if (pool && ids.length === 3 && saved.play_requests) {
    await clearTestChanges();
    for (const table of tables)
      for (const row of saved[table] ?? []) {
        const keys = Object.keys(row);
        await pool.query(
          `INSERT INTO afterhours.${table}(${keys.map((key) => `"${key}"`).join(",")}) VALUES(${keys.map((_, i) => `$${i + 1}`).join(",")})`,
          Object.values(row),
        );
      }
  }
  await Promise.all(contexts.map((context) => context.dispose()));
  await pool?.end();
});

test("discovery requires consent, lists opted-in offline profiles without emails, and keeps nudges private", async ({
  request,
}) => {
  expect((await request.get("/api/online/players")).status()).toBe(401);
  expect(
    (
      await request.post("/api/online/discovery", {
        data: { action: "heartbeat" },
      })
    ).status(),
  ).toBe(401);
  await post(0, { action: "heartbeat" });
  expect((await state(0)).discoverable).toBe(false);
  await visible();
  expect((await state(0)).discoverable).toBe(true);
  expect((await players(1)).some((player) => player.id === ids[0])).toBe(true);
  // A missing discovery row is private until the player explicitly opts in.
  await pool.query(
    "DELETE FROM afterhours.player_discovery WHERE profile_id=$1",
    [ids[1]],
  );
  expect((await players(0)).some((p) => p.id === ids[1])).toBe(false);
  await post(1, { action: "visibility", visible: true });
  await pool.query(
    "UPDATE afterhours.player_discovery SET seen_at=NULL WHERE profile_id=$1",
    [ids[1]],
  );
  const directory = await players(0);
  expect(directory.find((player) => player.id === ids[1])?.online).toBe(false);
  expect((await players(0, true)).some((player) => player.id === ids[1])).toBe(
    false,
  );
  for (const player of directory)
    expect(Object.keys(player).sort()).toEqual([
      "availableUntil",
      "avatar",
      "bio",
      "busy",
      "color",
      "id",
      "name",
      "online",
      "photo",
      "plan",
      "preferences",
    ]);
  const nudge = await post(0, {
    action: "nudge",
    playerId: ids[1],
    config,
    senderId: ids[2],
  });
  const retry = await post(0, { action: "nudge", playerId: ids[1], config });
  expect(retry.requestId).toBe(nudge.requestId);
  const reciprocal = await post(1, {
    action: "nudge",
    playerId: ids[0],
    config,
  });
  expect(reciprocal.requestId).toBe(nudge.requestId);
  expect(reciprocal.requests[0].status).toBe("pending");
  expect((await state(2)).requests).toHaveLength(0);
  const incoming = (await state(1)).requests[0];
  expect(incoming).toMatchObject({
    direction: "incoming",
    status: "pending",
    roomId: null,
    config,
    player: { id: ids[0] },
  });
  expect(JSON.stringify(incoming)).not.toContain("@example.invalid");
  await post(0, { action: "accept", requestId: nudge.requestId }, 403);
  await post(2, { action: "accept", requestId: nudge.requestId }, 404);
  await post(1, { action: "cancel", requestId: nudge.requestId }, 403);
  await post(1, { action: "decline", requestId: nudge.requestId });
  await post(1, { action: "accept", requestId: nudge.requestId }, 409);
  await post(0, { action: "nudge", playerId: ids[1], config }, 429);
  const cancellable = await post(0, {
    action: "nudge",
    playerId: ids[2],
    config,
  });
  await post(0, { action: "cancel", requestId: cancellable.requestId });
  await post(2, { action: "accept", requestId: cancellable.requestId }, 409);
  const expiring = await post(1, { action: "nudge", playerId: ids[2], config });
  await pool.query(
    "UPDATE afterhours.play_requests SET expires_at=now()-interval '1 second' WHERE id=$1",
    [expiring.requestId],
  );
  expect(
    (await state(2)).requests.find(
      (r: { id: string }) => r.id === expiring.requestId,
    ).status,
  ).toBe("expired");
  await post(2, { action: "accept", requestId: expiring.requestId }, 409);
});

test("simultaneous accepts create one private two-account table and never expose its invite", async () => {
  await visible();
  const nudge = await post(0, {
    action: "nudge",
    playerId: ids[1],
    config: { ...config, mode: "together", edition: 2 },
  });
  const oldClient = await contexts[1].post("/api/online/discovery", {
    data: { action: "accept", requestId: nudge.requestId },
    headers: { Authorization: `Bearer ${tokens[1]}`, Origin: base },
  });
  expect(oldClient.status()).toBe(409);
  expect((await oldClient.json()).error).toContain("Reload Afterhours");
  const accepted = await Promise.all([
    post(1, { action: "accept", requestId: nudge.requestId }),
    post(1, { action: "accept", requestId: nudge.requestId }),
  ]);
  const roomId = accepted[0].requests.find(
    (r: { id: string }) => r.id === nudge.requestId,
  ).roomId;
  roomIds.push(roomId);
  expect(accepted[0].activeRoomId).toBe(roomId);
  expect((await state(0)).activeRoomId).toBe(roomId);
  expect(
    accepted[1].requests.find((r: { id: string }) => r.id === nudge.requestId)
      .roomId,
  ).toBe(roomId);
  expect(
    accepted.every((result) => !JSON.stringify(result).includes("invite")),
  ).toBe(true);
  expect(
    (
      await pool.query(
        "SELECT profile_id FROM afterhours.online_members WHERE room_id=$1 AND active ORDER BY profile_id",
        [roomId],
      )
    ).rows
      .map((row) => row.profile_id)
      .sort(),
  ).toEqual(ids.slice(0, 2).sort());
  await room(2, { roomId, action: "poll" }, 403);
  await room(2, { roomId, action: "join", invite: "invented-secret" }, 403);
  const joined = await room(1, { roomId, action: "join" });
  expect(joined.room.members).toHaveLength(2);
  expect(joined.room.heat).toBe("chill");
  expect(joined.room.mode).toBe("together");
  await room(1, { roomId, action: "start" }, 403);
  await room(0, { roomId, action: "start" });
  await post(0, { action: "nudge", playerId: ids[2], config }, 409);
  await room(0, { roomId, action: "leave" });
});

test("blocking ends shared rooms, withdrawing consent cancels nudges, and rate limits are enforced", async () => {
  await visible();
  const created = await room(0, { action: "create", input: config });
  roomIds.push(created.room.id);
  await room(1, {
    roomId: created.room.id,
    action: "join",
    invite: created.invite,
  });
  await post(1, { action: "block", playerId: ids[0] });
  expect((await players(0)).some((player) => player.id === ids[1])).toBe(false);
  expect((await players(1)).some((player) => player.id === ids[0])).toBe(false);
  await room(0, { roomId: created.room.id, action: "poll" }, 404);
  await post(0, { action: "nudge", playerId: ids[1], config }, 404);
  const blockedInvite = await room(0, { action: "create", input: config });
  roomIds.push(blockedInvite.room.id);
  await room(
    1,
    {
      action: "join",
      roomId: blockedInvite.room.id,
      invite: blockedInvite.invite,
    },
    403,
  );
  await room(0, { action: "leave", roomId: blockedInvite.room.id });
  await post(0, { action: "unblock", playerId: ids[1] });
  expect((await players(0)).some((player) => player.id === ids[1])).toBe(false);
  await post(1, { action: "unblock", playerId: ids[0] });
  expect((await players(0)).some((player) => player.id === ids[1])).toBe(true);
  const nudge = await post(0, { action: "nudge", playerId: ids[1], config });
  await post(1, { action: "visibility", visible: false });
  expect(
    (await state(1)).requests.find(
      (r: { id: string }) => r.id === nudge.requestId,
    )?.status,
  ).toBe("cancelled");
  expect((await players(0)).some((player) => player.id === ids[1])).toBe(false);
  await post(1, { action: "decline", requestId: nudge.requestId }, 409);
  await post(1, { action: "visibility", visible: true });
  await post(0, { action: "nudge", playerId: ids[1], config }, 429);
  await post(0, { action: "nudge", playerId: ids[0], config }, 400);
  await post(
    0,
    {
      action: "nudge",
      playerId: ids[2],
      config: { ...config, mode: "unknown" },
    },
    400,
  );
  for (let i = 0; i < 10; i++)
    await pool.query(
      "INSERT INTO afterhours.play_requests(id,sender_id,recipient_id,mode,intensity,max_rounds,status) VALUES($1,$2,$3,'mix','chill',8,'expired')",
      [randomUUID(), ids[0], ids[1]],
    );
  await post(0, { action: "nudge", playerId: ids[2], config }, 429);
});

test("two signed-in browsers connect through an offline nudge and enter the same table", async ({
  browser,
}) => {
  await visible();
  await post(1, { action: "away" });
  const browserContexts = await Promise.all(
    [0, 1].map(async (i) =>
      browser.newContext({
        baseURL: base,
        storageState: await contexts[i].storageState(),
      }),
    ),
  );
  try {
    const sender = await browserContexts[0].newPage();
    const recipient = await browserContexts[1].newPage();
    const recipientAccount = await (
      await contexts[1].get("/api/online/account", {
        headers: { Authorization: `Bearer ${tokens[1]}` },
      })
    ).json();
    await sender.goto("/?online");
    await sender
      .getByRole("button", { name: "Find players", exact: true })
      .click();
    await sender
      .getByLabel("Find a player", { exact: true })
      .fill(recipientAccount.profile.name);
    const player = sender.getByRole("listitem").filter({
      has: sender.getByRole("heading", {
        name: recipientAccount.profile.name,
        exact: true,
      }),
    });
    await expect(player.getByText("Offline", { exact: true })).toBeVisible();
    await player.getByRole("button", { name: "Nudge", exact: true }).click();
    await expect(
      player.getByRole("button", { name: "Nudge sent", exact: true }),
    ).toBeVisible();
    await sender.keyboard.press("Escape");
    await recipient.goto("/?online");
    await recipient
      .getByRole("button", { name: "View nudges", exact: true })
      .click();
    await recipient
      .getByRole("button", { name: "Accept", exact: true })
      .click();
    await expect(recipient).toHaveURL(/online=[a-f0-9-]{36}$/, {
      timeout: 15000,
    });
    const roomId = new URL(recipient.url()).searchParams.get("online")!;
    roomIds.push(roomId);
    await expect(
      sender.getByRole("button", { name: "Open table", exact: true }),
    ).toBeVisible({ timeout: 35000 });
    await sender
      .getByRole("button", { name: "Open table", exact: true })
      .click();
    await expect(sender).toHaveURL(new RegExp(`online=${roomId}$`));
    await expect(
      sender.getByRole("button", { name: "Copy room invitation", exact: true }),
    ).toHaveCount(0);
    await expect(
      sender.getByRole("button", { name: "Start together", exact: true }),
    ).toBeEnabled({ timeout: 15000 });
    await sender
      .getByRole("button", { name: "Start together", exact: true })
      .click();
    await expect(
      recipient.getByRole("button", { name: "Start together", exact: true }),
    ).toHaveCount(0);
    expect((await room(0, { roomId, action: "poll" })).room.phase).not.toBe(
      "waiting",
    );
    expect(
      (await room(1, { roomId, action: "poll" })).room.members,
    ).toHaveLength(2);
    await room(0, { roomId, action: "leave" });
  } finally {
    await Promise.all(browserContexts.map((c) => c.close()));
  }
});
