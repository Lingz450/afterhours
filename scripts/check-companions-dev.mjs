// Manual integration check: development database only; no real model requests.
import "dotenv/config";
import pg from "pg";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createAccountRoom } from "../server/create-account-room.mjs";
import { performAction, membersFor, snapshot } from "../server/online-api.mjs";
import {
  createCompanionHooks,
  publicRoomContext,
} from "../server/companion/engine.mjs";
import { fallbackCompanionMove } from "../server/companion/planner.mjs";
import { getPersona } from "../server/companions/index.mjs";
import { companionId } from "../server/companion/config.mjs";
import {
  ensureRelationship,
  saveExtractedMemories,
  memoryView,
  forgetMemories,
  setMemorySettings,
} from "../server/companion/memory.mjs";
import { reserveBudget, settleBudget } from "../server/companion/budget.mjs";
const url = new URL(process.env.DATABASE_URL);
if (!url.hostname.startsWith("ep-noisy-leaf-b94jh74e"))
  throw Error("Only the known development endpoint is allowed.");
url.searchParams.set("sslmode", "verify-full");
process.env.AFTERHOURS_COMPANIONS_ENABLED = "true";
process.env.AFTERHOURS_COMPANION_MOCK = "true";
const pool = new pg.Pool({ connectionString: url.href, max: 4 });
const users = [],
  profiles = [],
  rooms = [];
let now = Date.now();
const hooks = createCompanionHooks({
  performAction,
  membersFor,
  snapshot,
  clock: () => now,
  random: () => 0.9,
  generate: () => {
    throw Error("Unexpected provider call");
  },
});
const tx = async (fn) => {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const v = await fn(c);
    await c.query("COMMIT");
    return v;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
};
try {
  for (let i = 0; i < 2; i++)
    await tx(async (c) => {
      const id = randomUUID();
      await c.query(
        'INSERT INTO neon_auth."user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
        [id, "Companion check", `companion-check-${id}@example.invalid`],
      );
      users.push(id);
      const p = (
        await c.query(
          `INSERT INTO afterhours.profiles(auth_user_id,display_name,bio,avatar,color,adult_confirmed_at,preferences) VALUES($1,$2,'Development fixture',0,0,now(),'{"ceiling":"afterdark"}') RETURNING *`,
          [id, `Companion fixture ${i}`],
        )
      ).rows[0];
      profiles.push(p);
    });
  const human = profiles[0],
    bot = companionId("mara");
  const games = process.argv.includes("--checks-only")
    ? []
    : (process.argv
        .find((s) => s.startsWith("--games="))
        ?.slice(8)
        .split(",") ?? [
        "takes",
        "truth",
        "never",
        "rather",
        "likely",
        "lies",
        "knowme",
        "together",
        "bothsides",
        "meld",
        "whosaid",
        "rank",
      ]);
  for (const game of games) {
    const roomId = await tx(async (c) => {
      const { room } = await createAccountRoom(
        c,
        human.id,
        { mode: game, heat: "chill", rounds: 8, deep: false, edition: 3 },
        bot,
        "companion",
      );
      rooms.push(room.id);
      if (game === "whosaid")
        await c.query(
          "INSERT INTO afterhours.online_members(room_id,profile_id,seat) VALUES($1,$2,2)",
          [room.id, profiles[1].id],
        );
      await performAction(
        c,
        room,
        await membersFor(c, room.id),
        human,
        "start",
        {},
      );
      await hooks.queueRoomWork(c, room, await membersFor(c, room.id));
      return room.id;
    });
    const target = game === "takes" ? 8 : 2;
    let final;
    for (let step = 0; step < 100; step++) {
      final = await tx(async (c) => {
        const room = (
          await c.query(
            "SELECT * FROM afterhours.online_rooms WHERE id=$1 FOR UPDATE",
            [roomId],
          )
        ).rows[0];
        const members = await membersFor(c, roomId);
        for (const p of profiles.filter((p) =>
          members.some((m) => m.id === p.id),
        )) {
          const view = await snapshot(c, room, p.id);
          const move = fallbackCompanionMove(
            publicRoomContext(view),
            getPersona("ellis"),
          );
          if (move)
            await performAction(c, room, members, p, move.action, move.input);
          else if (
            view.phase === "reveal" &&
            !view.product.ready.includes(p.id)
          )
            await performAction(c, room, members, p, "ready", {
              round: room.round_number,
            });
        }
        await hooks.queueRoomWork(c, room, await membersFor(c, roomId));
        now += 20000;
        await c.query(
          "UPDATE afterhours.companion_actions SET due_at=now() WHERE room_id=$1 AND status='prepared'",
          [roomId],
        );
        return snapshot(c, room, human.id);
      });
      if (final.phase === "finished" || final.round > target) break;
      await hooks.processRoomWork(pool, roomId, { actorId: human.id });
    }
    assert.ok(
      final.phase === "finished" || final.round > target,
      `${game} stalled: ${JSON.stringify({ phase: final.phase, round: final.round, companion: final.companion })}`,
    );
    console.log(
      `${game}: shared executor + leased mock queue passed (${final.round} rounds)`,
    );
  }
  await tx(async (c) => {
    const rel = await ensureRelationship(c, human.id, "mara", {
      memoryEnabled: true,
    });
    await c.query(
      "UPDATE afterhours.companion_relationships SET memory_enabled=true WHERE profile_id=$1 AND companion_key='mara'",
      [human.id],
    );
    await saveExtractedMemories(c, human.id, "mara", rel.memory_generation, [
      { kind: "preference", content: "Likes quiet weekends.", importance: 3 },
    ]);
    assert.equal((await memoryView(c, human.id, "mara")).memories.length, 1);
    await forgetMemories(c, human.id, "mara");
    assert.equal((await memoryView(c, human.id, "mara")).memories.length, 0);
    assert.equal(
      await saveExtractedMemories(c, human.id, "mara", rel.memory_generation, [
        { kind: "preference", content: "Likes quiet weekends.", importance: 3 },
      ]),
      0,
    );
  });
  console.log("memory: real delete and stale completion rejection passed");
  await tx(async (c) => {
    await ensureRelationship(c, human.id, "ellis");
    await setMemorySettings(c, human.id, "ellis", {
      memoryEnabled: true,
      shareAcrossCompanions: true,
    });
    await setMemorySettings(c, human.id, "mara", {
      memoryEnabled: true,
      shareAcrossCompanions: true,
    });
    const ellis = (
      await c.query(
        "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key='ellis'",
        [human.id],
      )
    ).rows[0];
    await saveExtractedMemories(c, human.id, "ellis", ellis.memory_generation, [
      {
        kind: "preference",
        content: "Prefers coffee before a game.",
        importance: 3,
      },
    ]);
    const shared = (await memoryView(c, human.id, "mara")).memories.find(
      (m) => m.sourceCompanionKey === "ellis",
    );
    assert.ok(shared, "consented shared fact must be visible");
    await forgetMemories(c, human.id, "mara", shared.id);
    assert.equal(
      (await memoryView(c, human.id, "ellis")).memories.length,
      0,
      "shared delete removes actual owner source",
    );
    await forgetMemories(c, human.id, "mara");
    assert.equal(
      (await memoryView(c, human.id, "mara")).shareAcrossCompanions,
      false,
    );
  });
  console.log(
    "shared memory: actual source visible/deletable; forget resets sharing",
  );
  if (!rooms.length)
    await tx(async (c) => {
      const { room } = await createAccountRoom(
        c,
        human.id,
        { mode: "takes", heat: "chill", rounds: 8, deep: false, edition: 3 },
        bot,
        "companion",
      );
      rooms.push(room.id);
    });
  const secret = randomUUID(),
    nightId = randomUUID(),
    jobKey = randomUUID();
  const opts = {
    profileId: human.id,
    roomId: rooms[0],
    nightId,
    jobKey,
    model: "claude-haiku-5-5",
    purpose: "game",
    inputTokenBound: 1000,
    maxTokens: 100,
    secret,
  };
  const reservations = await Promise.all([
    tx((c) => reserveBudget(c, opts)),
    tx((c) => reserveBudget(c, opts)),
  ]);
  assert.equal(reservations.filter((r) => !r.reused).length, 1);
  assert.equal(reservations[0].id, reservations[1].id);
  await tx((c) =>
    settleBudget(
      c,
      reservations.find((r) => !r.reused),
      { input_tokens: 100, output_tokens: 10 },
    ),
  );
  console.log(
    "budget: concurrent reservations billed once; zero provider requests",
  );
  if (process.argv.includes("--checks-only")) {
    const roomId = rooms.at(-1);
    await tx(async (c) => {
      const room = (
        await c.query(
          "SELECT * FROM afterhours.online_rooms WHERE id=$1 FOR UPDATE",
          [roomId],
        )
      ).rows[0];
      const members = await membersFor(c, roomId);
      await performAction(c, room, members, human, "start", {});
      await performAction(c, room, members, human, "answer", {
        round: 1,
        answer: { type: "choice", value: 2 },
      });
      await hooks.queueRoomWork(c, room, members);
      // A different companion's sharing/OFF switch invalidates this owner's
      // queued work too. The current game must resume with fresh context.
      await setMemorySettings(c, human.id, "ellis", { memoryEnabled: false });
      await hooks.queueRoomWork(c, room, members);
      await c.query(
        "DELETE FROM afterhours.companion_actions WHERE room_id=$1 AND kind<>'answer'",
        [roomId],
      );
    });
    await Promise.all([
      hooks.processRoomWork(pool, roomId, { actorId: human.id }),
      hooks.processRoomWork(pool, roomId, { actorId: human.id }),
    ]);
    now += 20000;
    await pool.query(
      "UPDATE afterhours.companion_actions SET due_at=now() WHERE room_id=$1 AND kind='answer' AND status='prepared'",
      [roomId],
    );
    await Promise.all([
      hooks.processRoomWork(pool, roomId, { actorId: human.id }),
      hooks.processRoomWork(pool, roomId, { actorId: human.id }),
    ]);
    assert.equal(
      (
        await pool.query(
          "SELECT count(*)::int AS n FROM afterhours.online_answers WHERE room_id=$1 AND profile_id=$2 AND round_number=1",
          [roomId, bot],
        )
      ).rows[0].n,
      1,
    );
    assert.equal(
      (
        await pool.query(
          "SELECT count(*)::int AS n FROM afterhours.companion_actions WHERE room_id=$1 AND kind='answer' AND status='done'",
          [roomId],
        )
      ).rows[0].n,
      1,
    );
    console.log(
      "parallel worker polls: one claimed answer and one applied AI answer",
    );
  }
} finally {
  await pool.query(
    "DELETE FROM afterhours.online_rooms WHERE id=ANY($1::uuid[])",
    [rooms],
  );
  await pool.query("DELETE FROM afterhours.profiles WHERE id=ANY($1::uuid[])", [
    profiles.map((p) => p.id),
  ]);
  await pool.query('DELETE FROM neon_auth."user" WHERE id=ANY($1::uuid[])', [
    users,
  ]);
  await pool.end();
}
