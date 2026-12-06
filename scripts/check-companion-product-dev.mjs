// Manual development-only SQL check; zero model/email calls and own UUID fixtures only.
import "dotenv/config";
import pg from "pg";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createAccountRoom } from "../server/create-account-room.mjs";
import { performAction, membersFor, snapshot } from "../server/online-api.mjs";
import { companionProductMoves } from "../server/companion/product-moves.mjs";
import { companionId } from "../server/companion/config.mjs";
const url = new URL(process.env.DATABASE_URL ?? "");
if (
  url.hostname.split(".")[0].replace(/-pooler$/, "") !==
    "ep-noisy-leaf-b94jh74e" ||
  !url.hostname.endsWith(".neon.tech")
)
  throw Error(
    "Only verified development endpoint ep-noisy-leaf-b94jh74e is allowed",
  );
url.searchParams.set("sslmode", "verify-full");
delete process.env.ANTHROPIC_API_KEY;
delete process.env.RESEND_API_KEY;
process.env.NODE_ENV = "test";
process.env.AFTERHOURS_COMPANIONS_ENABLED = "true";
process.env.AFTERHOURS_COMPANION_MOCK = "true";
const pool = new pg.Pool({
  connectionString: url.href,
  max: 1,
  query_timeout: 15000,
  connectionTimeoutMillis: 15000,
});
const userId = randomUUID(),
  rooms = [],
  nights = [];
let profileId;
const tx = async (fn) => {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL statement_timeout='10000ms'");
    const v = await fn(c);
    await c.query("COMMIT");
    return v;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
};
try {
  await tx(async (c) => {
    await c.query(
      'INSERT INTO neon_auth."user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
      [
        userId,
        "Companion product check",
        `companion-product-check-${userId}@example.invalid`,
      ],
    );
    const human = (
      await c.query(
        "INSERT INTO afterhours.profiles(auth_user_id,display_name,bio,avatar,color,adult_confirmed_at,preferences) VALUES($1,'Product fixture','Isolated development check',0,0,now(),$2) RETURNING *",
        [userId, { ceiling: "afterdark" }],
      )
    ).rows[0];
    profileId = human.id;
    const bot = (
      await c.query(
        "SELECT * FROM afterhours.profiles WHERE id=$1 AND is_companion",
        [companionId("mara")],
      )
    ).rows[0];
    assert.ok(bot);
    const { room } = await createAccountRoom(
      c,
      human.id,
      { mode: "rather", heat: "chill", rounds: 8, deep: false, edition: 3 },
      bot.id,
      "companion",
    );
    rooms.push(room.id);
    nights.push(room.night_id);
    const members = await membersFor(c, room.id, human.id);
    await performAction(c, room, members, human, "start", {});
    for (const profile of [human, bot])
      await performAction(c, room, members, profile, "answer", {
        round: room.round_number,
        answer: { type: "choice", value: 0 },
      });
    await performAction(c, room, members, human, "mood", {
      round: room.round_number,
      heat: "bold",
      deep: true,
    });
    let move = companionProductMoves(await snapshot(c, room, bot.id)).find(
      (m) => m.action === "mood-vote",
    );
    assert.ok(move);
    assert.equal(move.input.yes, true);
    await performAction(c, room, members, bot, move.action, move.input);
    assert.equal(room.intensity, "bold");
    assert.equal(room.extras.moodProposal, undefined);
    await performAction(c, room, members, human, "mood", {
      round: room.round_number,
      heat: "afterdark",
      deep: true,
    });
    move = companionProductMoves(await snapshot(c, room, bot.id), {
      noFlirt: true,
    }).find((m) => m.action === "mood-vote");
    assert.ok(move);
    assert.equal(move.input.yes, false);
    await performAction(c, room, members, bot, move.action, move.input);
    assert.equal(room.intensity, "bold");
    await performAction(c, room, members, human, "reaction", {
      round: room.round_number,
      kind: "Tell me more",
    });
    move = companionProductMoves(await snapshot(c, room, bot.id)).find(
      (m) => m.action === "story-response",
    );
    assert.ok(move);
    assert.equal(move.input.choice, "text");
    await performAction(c, room, members, bot, move.action, move.input);
    assert.ok(room.extras.storyRequests.every((r) => r.resolved));
    await performAction(c, room, members, bot, "reaction", {
      round: room.round_number,
      kind: "Same",
    });
    const view = await snapshot(c, room, human.id);
    assert.ok(
      view.messages.some((m) => m.authorIsCompanion && m.reaction === "Same"),
    );
    assert.ok(
      view.messages.some(
        (m) => m.authorIsCompanion && m.text === "I’ll type the story.",
      ),
    );
  });
  console.log(
    "Real SQL passed: AI accepts eligible mood, respects no-flirt decline, acknowledges story in text, reacts through shared validation.",
  );
  console.log("No model/email calls.");
} finally {
  try {
    await pool.query(
      "DELETE FROM afterhours.online_rooms WHERE id=ANY($1::uuid[])",
      [rooms],
    );
    await pool.query(
      "DELETE FROM afterhours.product_events WHERE night_key=ANY($1::uuid[]) OR cohort_key IN(SELECT key FROM afterhours.cohort_keys WHERE profile_id=$2)",
      [nights, profileId ?? null],
    );
    if (profileId)
      await pool.query("DELETE FROM afterhours.profiles WHERE id=$1", [
        profileId,
      ]);
    await pool.query('DELETE FROM neon_auth."user" WHERE id=$1', [userId]);
    console.log("Removed isolated product fixtures.");
  } finally {
    await pool.end();
  }
}
