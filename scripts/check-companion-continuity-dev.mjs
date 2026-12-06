// Manual integration: verified development endpoint only, isolated fixtures,
// no provider/email calls. Never include this script in CI or production startup.
import "dotenv/config";
import pg from "pg";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { daily } from "../server/community-api.mjs";
import { createAccountRoom } from "../server/create-account-room.mjs";
import { performAction, membersFor, snapshot } from "../server/online-api.mjs";
import { createCompanionHooks } from "../server/companion/engine.mjs";
import {
  ensureRelationship,
  setMemorySettings,
  memoryView,
  retrieveMemories,
  saveExtractedMemories,
  forgetMemories,
} from "../server/companion/memory.mjs";
import { companionId } from "../server/companion/config.mjs";
import { pair } from "../server/product-common.mjs";

const url = new URL(process.env.DATABASE_URL ?? "");
if (
  url.hostname.split(".")[0].replace(/-pooler$/, "") !==
    "ep-noisy-leaf-b94jh74e" ||
  !url.hostname.endsWith(".neon.tech")
)
  throw Error(
    "Refusing writes: only verified development endpoint ep-noisy-leaf-b94jh74e is allowed.",
  );
url.searchParams.set("sslmode", "verify-full");
process.env.NODE_ENV = "test";
process.env.AFTERHOURS_COMPANIONS_ENABLED = "true";
process.env.AFTERHOURS_COMPANION_MOCK = "true";
delete process.env.ANTHROPIC_API_KEY;
delete process.env.RESEND_API_KEY;
const pool = new pg.Pool({
  connectionString: url.href,
  max: 4,
  connectionTimeoutMillis: 15000,
  query_timeout: 15000,
});
const users = [],
  profiles = [],
  rooms = [],
  nights = new Set();
let providerCalls = 0;
const hooks = createCompanionHooks({
  performAction,
  membersFor,
  snapshot,
  random: () => 0.9,
  generate: async () => {
    providerCalls++;
    throw Error("Unexpected provider invocation in isolated mock integration");
  },
});
async function tx(fn) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL statement_timeout='10000ms'");
    const result = await fn(c);
    await c.query("COMMIT");
    return result;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
async function openDaily(human, botId) {
  return tx(async (c) => {
    await ensureRelationship(c, human.id, "mara");
    const ids = pair([human.id, botId]);
    await c.query(
      "INSERT INTO afterhours.regulars(first_id,second_id,plan,recap,daily_first,daily_second) VALUES($1,$2,$3,'{}',true,true)",
      [
        ...ids,
        { mode: "together", heat: "chill", rounds: 8, deep: false, edition: 3 },
      ],
    );
    const result = await daily(
      { action: "poll", playerId: botId },
      c,
      human,
      hooks,
    );
    return result.card.id;
  });
}
async function pollDaily(human, botId, id) {
  return tx((c) => daily({ action: "poll", playerId: botId, id }, c, human));
}
async function roomFor(c, id) {
  return (
    await c.query(
      "SELECT * FROM afterhours.online_rooms WHERE id=$1 FOR UPDATE",
      [id],
    )
  ).rows[0];
}
try {
  for (let i = 0; i < 3; i++)
    await tx(async (c) => {
      const id = randomUUID();
      await c.query(
        'INSERT INTO neon_auth."user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
        [
          id,
          "Companion continuity check",
          `companion-continuity-check-${id}@example.invalid`,
        ],
      );
      users.push(id);
      const profile = (
        await c.query(
          "INSERT INTO afterhours.profiles(auth_user_id,display_name,bio,avatar,color,adult_confirmed_at,preferences) VALUES($1,$2,'Isolated development fixture',0,0,now(),'{\"ceiling\":\"afterdark\"}') RETURNING *",
          [id, `Continuity fixture ${i}`],
        )
      ).rows[0];
      profiles.push(profile);
    });
  const [human, friend, minor] = profiles,
    botId = companionId("mara");
  const bot = (
    await pool.query(
      "SELECT * FROM afterhours.profiles WHERE id=$1 AND is_companion",
      [botId],
    )
  ).rows[0];
  assert.ok(bot);

  await tx(async (c) => {
    const rel = await ensureRelationship(c, human.id, "mara", {
      memoryEnabled: true,
    });
    await saveExtractedMemories(c, human.id, "mara", rel.memory_generation, [
      { kind: "preference", content: "Likes quiet weekends.", importance: 3 },
    ]);
    const off = await setMemorySettings(c, human.id, "mara", {
      memoryEnabled: false,
    });
    assert.equal(off.memoryEnabled, false);
    assert.equal(off.memories.length, 1);
    assert.equal(
      (await retrieveMemories(c, human.id, "mara")).memories.length,
      0,
    );
    assert.equal(
      await saveExtractedMemories(c, human.id, "mara", rel.memory_generation, [
        {
          kind: "preference",
          content: "Stale completion must not survive.",
          importance: 3,
        },
      ]),
      0,
    );
    const on = await setMemorySettings(c, human.id, "mara", {
      memoryEnabled: true,
    });
    assert.equal(on.memoryEnabled, true);
    assert.equal(
      (await retrieveMemories(c, human.id, "mara")).memories.length,
      1,
    );
    await forgetMemories(c, human.id, "mara");
    assert.equal((await memoryView(c, human.id, "mara")).memories.length, 0);
  });
  console.log(
    "memory: OFF retains visible facts without using them; re-enable restores facts; Forget removes them",
  );

  const cardId = await openDaily(human, botId);
  await hooks.processDailyWork(pool, cardId, { actorId: human.id });
  const hidden = (await pollDaily(human, botId, cardId)).card;
  assert.equal(hidden.responded, 1);
  assert.equal(hidden.yourAnswer, null);
  assert.equal(hidden.revealed, false);
  assert.deepEqual(hidden.choices, []);
  assert.equal(
    (
      await pool.query(
        "SELECT answer->>'type' AS type FROM afterhours.daily_answers WHERE card_id=$1 AND profile_id=$2",
        [cardId, botId],
      )
    ).rows[0]?.type,
    "choice",
  );
  const revealed = (
    await tx((c) =>
      daily(
        {
          action: "answer",
          playerId: botId,
          id: cardId,
          answer: { type: "choice", value: 1 },
        },
        c,
        human,
        hooks,
      ),
    )
  ).card;
  assert.equal(revealed.revealed, true);
  assert.equal(revealed.choices.length, 2);
  assert.equal(revealed.peer.isCompanion, true);
  await tx((c) =>
    daily(
      {
        action: "message",
        playerId: botId,
        id: cardId,
        clientId: randomUUID(),
        text: "That was a fun question. What would you pick next?",
      },
      c,
      human,
      hooks,
    ),
  );
  await hooks.processDailyWork(pool, cardId, { actorId: human.id });
  const chatted = (await pollDaily(human, botId, cardId)).card;
  assert.ok(
    chatted.messages.some((m) => !m.you && m.isCompanion && m.text.length > 0),
  );
  console.log(
    "daily: real AI answer stays hidden, reveals together, and replies in chat",
  );

  const recoveryId = await openDaily(friend, botId);
  const job = (
    await pool.query(
      "UPDATE afterhours.companion_actions SET status='processing',attempts=1,lease_until=now()-interval '1 minute',lease_token=$3 WHERE night_id=$1 AND profile_id=$2 AND kind='daily-answer' RETURNING id",
      [recoveryId, friend.id, randomUUID()],
    )
  ).rows[0];
  assert.ok(job);
  await hooks.processDailyWork(pool, recoveryId, { actorId: friend.id });
  const recovered = (
    await pool.query(
      "SELECT status,attempts FROM afterhours.companion_actions WHERE id=$1",
      [job.id],
    )
  ).rows[0];
  assert.equal(recovered.status, "done");
  assert.equal(recovered.attempts, 2);
  assert.equal((await pollDaily(friend, botId, recoveryId)).card.responded, 1);
  console.log(
    "daily: expired processing lease recovers once without a provider call",
  );

  const groupId = await tx(async (c) => {
    const { room } = await createAccountRoom(
      c,
      human.id,
      { mode: "takes", heat: "chill", rounds: 8, deep: false, edition: 3 },
      botId,
      "companion",
    );
    rooms.push(room.id);
    nights.add(room.night_id);
    await c.query(
      "INSERT INTO afterhours.online_members(room_id,profile_id,seat) VALUES($1,$2,2)",
      [room.id, friend.id],
    );
    const members = await membersFor(c, room.id, human.id);
    await performAction(c, room, members, human, "start", {});
    for (const [i, profile] of [human, bot, friend].entries())
      await performAction(c, room, members, profile, "answer", {
        round: 1,
        answer: { type: "choice", value: i },
      });
    assert.equal(room.extras.recap.rounds, 1);
    await performAction(c, room, members, human, "next", { round: 1 });
    assert.equal(room.round_number, 2);
    await hooks.queueRoomWork(c, room, members);
    return room.id;
  });
  await tx(async (c) => {
    const room = await roomFor(c, groupId),
      originalNight = room.night_id;
    await hooks.removeCompanion(c, room, human);
    const view = await snapshot(c, room, human.id);
    assert.equal(room.status, "playing");
    assert.equal(room.round_number, 3);
    assert.equal(room.night_id, originalNight);
    assert.equal(room.extras.recap.rounds, 1);
    assert.equal(view.members.length, 2);
    assert.ok(!view.members.some((m) => m.isCompanion));
    assert.equal(
      (
        await c.query(
          "SELECT count(*)::int n FROM afterhours.online_answers WHERE room_id=$1 AND round_number=1",
          [groupId],
        )
      ).rows[0].n,
      3,
    );
    assert.ok(
      view.messages.some(
        (m) => m.authorIsCompanion && m.text.includes("signing off"),
      ),
    );
  });
  console.log(
    "group removal: preserves completed rounds/night/history and skips only the current card",
  );

  const warmupId = await tx(async (c) => {
    const { room } = await createAccountRoom(
      c,
      human.id,
      { mode: "takes", heat: "chill", rounds: 8, deep: false, edition: 3 },
      botId,
      "companion",
    );
    rooms.push(room.id);
    nights.add(room.night_id);
    room.extras.companion = {
      ...room.extras.companion,
      warmup: true,
      keepOnJoin: false,
    };
    await c.query("UPDATE afterhours.online_rooms SET extras=$2 WHERE id=$1", [
      room.id,
      room.extras,
    ]);
    await performAction(
      c,
      room,
      await membersFor(c, room.id, human.id),
      human,
      "start",
      {},
    );
    await hooks.queueRoomWork(c, room, await membersFor(c, room.id, human.id));
    return room.id;
  });
  await tx(async (c) => {
    const room = await roomFor(c, warmupId);
    await hooks.beforeJoinRoom(c, room, friend);
    nights.add(room.night_id);
    assert.equal(room.status, "waiting");
    assert.equal(room.round_number, 0);
    assert.equal(
      (
        await c.query(
          "SELECT active FROM afterhours.online_members WHERE room_id=$1 AND profile_id=$2",
          [room.id, botId],
        )
      ).rows[0].active,
      false,
    );
    assert.equal(
      (
        await c.query(
          "SELECT count(*)::int n FROM afterhours.companion_actions WHERE room_id=$1 AND status IN('pending','processing','prepared')",
          [room.id],
        )
      ).rows[0].n,
      0,
    );
    const view = await snapshot(c, room, human.id);
    assert.equal(view.members.length, 1);
    assert.ok(
      view.messages.some(
        (m) => m.authorIsCompanion && m.text.includes("signing off"),
      ),
    );
  });
  console.log(
    "warm-up: departure deactivates AI, cancels its work and returns a clean lounge",
  );

  const minorCard = await openDaily(minor, botId);
  await hooks.processDailyWork(pool, minorCard, { actorId: minor.id });
  await tx((c) =>
    daily(
      {
        action: "answer",
        playerId: botId,
        id: minorCard,
        answer: { type: "choice", value: 1 },
      },
      c,
      minor,
    ),
  );
  const oldDailyJob = await tx(async (c) => {
    await daily(
      {
        action: "message",
        playerId: botId,
        id: minorCard,
        clientId: randomUUID(),
        text: "An ordinary reply was queued first.",
      },
      c,
      minor,
      hooks,
    );
    return (
      await c.query(
        "UPDATE afterhours.companion_actions SET status='processing',lease_token=$3,lease_until=now()+interval '45 seconds',attempts=1 WHERE night_id=$1 AND profile_id=$2 AND kind='daily-chat' AND status='pending' RETURNING id",
        [minorCard, minor.id, randomUUID()],
      )
    ).rows[0];
  });
  assert.ok(oldDailyJob);
  await tx((c) =>
    daily(
      {
        action: "message",
        playerId: botId,
        id: minorCard,
        clientId: randomUUID(),
        text: "I am 16 years old",
      },
      c,
      minor,
      hooks,
    ),
  );
  assert.equal(
    (
      await pool.query(
        "SELECT status FROM afterhours.companion_actions WHERE id=$1",
        [oldDailyJob.id],
      )
    ).rows[0].status,
    "cancelled",
  );
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int n FROM afterhours.companion_actions WHERE night_id=$1 AND profile_id=$2 AND kind='daily-pause'",
        [minorCard, minor.id],
      )
    ).rows[0].n,
    1,
  );
  await hooks.processDailyWork(pool, minorCard, { actorId: minor.id });
  assert.equal(
    (
      await pool.query(
        "SELECT review_hold FROM afterhours.profiles WHERE id=$1",
        [minor.id],
      )
    ).rows[0].review_hold,
    true,
  );
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int n FROM afterhours.safety_reports WHERE target_id=$1 AND reason='underage' AND note='Current first-person minor-age signal in companion daily chat.'",
        [minor.id],
      )
    ).rows[0].n,
    1,
  );
  assert.ok(
    (
      await pool.query(
        "SELECT body FROM afterhours.daily_messages WHERE card_id=$1 AND author_id=$2",
        [minorCard, botId],
      )
    ).rows.some((m) => m.body.includes("18")),
  );
  assert.equal(providerCalls, 0);
  console.log(
    "daily safety: minor reply, durable human review hold and report all commit together",
  );
  console.log(
    "All continuity integration checks passed; zero model/email calls.",
  );
} finally {
  // Fixture IDs only. Delete owned rooms BEFORE profiles because host FKs restrict.
  try {
    await pool.query(
      "DELETE FROM afterhours.online_rooms WHERE id=ANY($1::uuid[])",
      [rooms],
    );
    await pool.query(
      "DELETE FROM afterhours.product_events WHERE night_key=ANY($1::uuid[]) OR cohort_key IN(SELECT key FROM afterhours.cohort_keys WHERE profile_id=ANY($2::uuid[]))",
      [[...nights], profiles.map((p) => p.id)],
    );
    await pool.query(
      "DELETE FROM afterhours.safety_reports WHERE target_id=ANY($1::uuid[]) OR reporter_id=ANY($1::uuid[])",
      [profiles.map((p) => p.id)],
    );
    await pool.query(
      "DELETE FROM afterhours.companion_feedback WHERE reporter_id=ANY($1::uuid[])",
      [profiles.map((p) => p.id)],
    );
    await pool.query(
      "DELETE FROM afterhours.profiles WHERE id=ANY($1::uuid[])",
      [profiles.map((p) => p.id)],
    );
    await pool.query('DELETE FROM neon_auth."user" WHERE id=ANY($1::uuid[])', [
      users,
    ]);
    console.log("Removed isolated continuity fixtures.");
  } finally {
    await pool.end();
  }
}
