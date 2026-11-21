import { verifiedIdentity, onlineError as fail } from "./account-auth.mjs";
import {
  createAccountRoom,
  validateRoomConfig,
} from "./create-account-room.mjs";

const uuid = (value) =>
  typeof value === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
const publicProfile = (row) => ({
  id: row.id,
  name: row.display_name,
  bio: row.bio,
  avatar: row.avatar,
  color: row.color,
});
const eligible = `p.adult_confirmed_at IS NOT NULL AND u."emailVerified" AND (NOT coalesce(u.banned,false) OR u."banExpires"<now())`;
const blocked = `(b.blocker_id=$1 AND b.blocked_id=p.id) OR (b.blocked_id=$1 AND b.blocker_id=p.id)`;
const activeRoom = (
  id,
) => `(SELECT r.id FROM afterhours.online_members m JOIN afterhours.online_rooms r ON r.id=m.room_id
  WHERE m.profile_id=${id} AND m.active AND m.seen_at>now()-interval '55 seconds'
  AND r.status IN ('waiting','playing') AND r.expires_at>now() AND r.touched_at>now()-interval '30 minutes'
  AND (SELECT count(*) FROM afterhours.online_members m2 WHERE m2.room_id=r.id AND m2.active)=2
  ORDER BY m.seen_at DESC,r.id LIMIT 1)`;
const busy = (id) => `${activeRoom(id)} IS NOT NULL`;

async function lockPlayers(c, ids) {
  for (const id of [...new Set(ids)].sort())
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
      `afterhours-discovery:${id}`,
    ]);
}
async function canMeet(c, me, target) {
  const people = (
    await c.query(
      `SELECT p.id FROM afterhours.profiles p JOIN neon_auth."user" u ON u.id::text=p.auth_user_id
    JOIN afterhours.player_discovery d ON d.profile_id=p.id AND d.discoverable
    WHERE p.id=ANY($2::uuid[]) AND ${eligible} AND NOT EXISTS(SELECT 1 FROM afterhours.player_blocks b WHERE ${blocked})`,
      [me, [me, target]],
    )
  ).rows;
  if (people.length !== 2)
    throw fail("This player is not available for nudges.", 404);
}
async function assertAvailable(c, ids) {
  const result = await c.query(
    `SELECT p.id FROM afterhours.profiles p WHERE p.id=ANY($1::uuid[]) AND ${busy("p.id")} LIMIT 1`,
    [ids],
  );
  if (result.rows.length)
    throw fail(
      "One of you is in a room. Try again when you’re both free.",
      409,
    );
}
async function stateFor(c, me) {
  const preference = (
    await c.query(
      `SELECT coalesce((SELECT discoverable FROM afterhours.player_discovery WHERE profile_id=$1),false) AS discoverable,${busy("$1")} AS busy,${activeRoom("$1")} AS active_room_id`,
      [me],
    )
  ).rows[0];
  const requests = (
    await c.query(
      `SELECT q.id,q.sender_id,q.mode,q.intensity,q.deep,q.max_rounds,q.edition,q.created_at,q.expires_at,
    CASE WHEN q.status='pending' AND q.expires_at<=now() THEN 'expired' ELSE q.status END AS status,
    CASE WHEN r.status IN ('waiting','playing','finished') AND r.expires_at>now() AND r.touched_at>now()-interval '30 minutes'
      AND EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND m.profile_id=$1 AND m.active)
      THEN r.id ELSE NULL END AS room_id,p.id AS peer_id,p.display_name,p.bio,p.avatar,p.color
    FROM afterhours.play_requests q JOIN afterhours.profiles p ON p.id=CASE WHEN q.sender_id=$1 THEN q.recipient_id ELSE q.sender_id END
    JOIN neon_auth."user" u ON u.id::text=p.auth_user_id
    JOIN afterhours.player_discovery d ON d.profile_id=p.id
    LEFT JOIN afterhours.online_rooms r ON r.id=q.room_id
    WHERE (q.sender_id=$1 OR q.recipient_id=$1) AND q.created_at>now()-interval '24 hours'
    AND (d.discoverable OR q.status='accepted') AND ${eligible} AND NOT EXISTS(SELECT 1 FROM afterhours.player_blocks b WHERE ${blocked})
    ORDER BY (q.status='pending' AND q.expires_at>now()) DESC,q.created_at DESC,q.id DESC LIMIT 60`,
      [me],
    )
  ).rows;
  const blocks = (
    await c.query(
      `SELECT p.id,p.display_name,p.bio,p.avatar,p.color FROM afterhours.player_blocks b
    JOIN afterhours.profiles p ON p.id=b.blocked_id WHERE b.blocker_id=$1 ORDER BY b.created_at DESC LIMIT 200`,
      [me],
    )
  ).rows;
  return {
    discoverable: preference?.discoverable ?? false,
    busy: preference?.busy ?? false,
    activeRoomId: preference?.active_room_id ?? null,
    requests: requests.map((row) => ({
      id: row.id,
      direction: row.sender_id === me ? "outgoing" : "incoming",
      status: row.status,
      player: publicProfile({ ...row, id: row.peer_id }),
      config: {
        mode: row.mode,
        heat: row.intensity,
        deep: row.deep,
        rounds: row.max_rounds,
        ...(row.edition === 2 ? { edition: 2 } : {}),
      },
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      roomId: row.room_id,
    })),
    blocked: blocks.map((row) => publicProfile({ ...row, bio: "" })),
  };
}

export function attachDiscoveryApi(
  router,
  pool,
  { authenticate = verifiedIdentity } = {},
) {
  const handle = (fn) => async (req, res) => {
    let c;
    try {
      if (!pool) throw fail("Finding players is not available yet.", 503);
      const user = await authenticate(req, pool);
      c = await pool.connect();
      await c.query("BEGIN");
      const me = (
        await c.query(
          "SELECT id,adult_confirmed_at FROM afterhours.profiles WHERE auth_user_id=$1",
          [user.id],
        )
      ).rows[0];
      if (!me?.adult_confirmed_at)
        throw fail("Finish setting up your verified profile first.", 403);
      const result = await fn(req, c, me.id);
      await c.query("COMMIT");
      res.json({ ok: true, ...result });
    } catch (error) {
      if (c) await c.query("ROLLBACK").catch(() => {});
      res.status(error.status ?? 503).json({
        ok: false,
        error: error.status
          ? error.message
          : "Finding players is taking a moment. Try again.",
      });
    } finally {
      c?.release();
    }
  };
  router.get(
    "/api/online/discovery",
    handle(async (_req, c, me) => stateFor(c, me)),
  );
  router.get(
    "/api/online/players",
    handle(async (req, c, me) => {
      const search = req.query.q ?? "",
        offset = Number(req.query.offset ?? 0),
        onlyOnline = req.query.online ?? "false";
      if (
        typeof search !== "string" ||
        search.length > 40 ||
        !Number.isInteger(offset) ||
        offset < 0 ||
        offset > 1000 ||
        !["true", "false"].includes(onlyOnline)
      )
        throw fail("Check your player search.");
      const rows = (
        await c.query(
          `SELECT p.id,p.display_name,p.bio,p.avatar,p.color,
      d.seen_at>now()-interval '55 seconds' AS online,${busy("p.id")} AS busy
      FROM afterhours.profiles p JOIN neon_auth."user" u ON u.id::text=p.auth_user_id
      JOIN afterhours.player_discovery d ON d.profile_id=p.id AND d.discoverable
      WHERE p.id<>$1 AND ${eligible} AND position(lower($2) in lower(p.display_name))>0
      AND ($3::boolean=false OR d.seen_at>now()-interval '55 seconds')
      AND NOT EXISTS(SELECT 1 FROM afterhours.player_blocks b WHERE ${blocked})
      ORDER BY online DESC NULLS LAST,lower(p.display_name),p.id LIMIT 25 OFFSET $4`,
          [me, search.trim(), onlyOnline === "true", offset],
        )
      ).rows;
      return {
        players: rows.slice(0, 24).map((row) => ({
          ...publicProfile(row),
          online: Boolean(row.online),
          busy: row.busy,
        })),
        hasMore: offset < 984 && rows.length > 24,
      };
    }),
  );
  router.post(
    "/api/online/discovery",
    handle(async (req, c, me) => {
      const input = req.body ?? {};
      if (input.action === "heartbeat") {
        await c.query(
          `INSERT INTO afterhours.player_discovery(profile_id,seen_at) VALUES($1,now())
        ON CONFLICT(profile_id) DO UPDATE SET seen_at=now()`,
          [me],
        );
      } else if (input.action === "away") {
        await c.query(
          "UPDATE afterhours.player_discovery SET seen_at=NULL WHERE profile_id=$1",
          [me],
        );
      } else if (input.action === "visibility") {
        if (typeof input.visible !== "boolean")
          throw fail("Choose whether people can find you.");
        await lockPlayers(c, [me]);
        await c.query(
          `INSERT INTO afterhours.player_discovery(profile_id,discoverable,seen_at) VALUES($1,$2,now())
        ON CONFLICT(profile_id) DO UPDATE SET discoverable=$2,seen_at=now(),updated_at=now()`,
          [me, input.visible],
        );
        if (!input.visible)
          await c.query(
            "UPDATE afterhours.play_requests SET status='cancelled',responded_at=now() WHERE (sender_id=$1 OR recipient_id=$1) AND status='pending'",
            [me],
          );
      } else if (["block", "unblock", "nudge"].includes(input.action)) {
        if (!uuid(input.playerId) || input.playerId === me)
          throw fail("Choose another player.");
        const target = input.playerId;
        await lockPlayers(c, [me, target]);
        if (input.action === "block") {
          const exists = (
            await c.query(
              "SELECT id FROM afterhours.profiles WHERE id=$1 AND auth_user_id IS NOT NULL",
              [target],
            )
          ).rows[0];
          if (!exists) throw fail("This player is not available.", 404);
          // Lock shared rooms before inserting the block's profile FKs. Room
          // actions also lock rooms before profiles; this avoids lock inversion.
          const rooms = (
            await c.query(
              `SELECT r.id FROM afterhours.online_rooms r WHERE r.status<>'closed'
          AND EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND m.profile_id=$1 AND m.active)
          AND EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND m.profile_id=$2 AND m.active)
          ORDER BY r.id FOR UPDATE`,
              [me, target],
            )
          ).rows;
          await c.query(
            "INSERT INTO afterhours.player_blocks(blocker_id,blocked_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
            [me, target],
          );
          await c.query(
            "UPDATE afterhours.online_rooms SET status='closed',revision=revision+1,touched_at=now() WHERE id=ANY($1::uuid[])",
            [rooms.map((r) => r.id)],
          );
          await c.query(
            "UPDATE afterhours.play_requests SET status='cancelled',responded_at=now() WHERE status='pending' AND ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1))",
            [me, target],
          );
        } else if (input.action === "unblock") {
          await c.query(
            "DELETE FROM afterhours.player_blocks WHERE blocker_id=$1 AND blocked_id=$2",
            [me, target],
          );
        } else {
          const config = validateRoomConfig(input.config);
          await canMeet(c, me, target);
          await assertAvailable(c, [me, target]);
          await c.query(
            "UPDATE afterhours.play_requests SET status='expired',responded_at=now() WHERE status='pending' AND expires_at<=now() AND ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1))",
            [me, target],
          );
          const existing = (
            await c.query(
              "SELECT id FROM afterhours.play_requests WHERE status='pending' AND ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1))",
              [me, target],
            )
          ).rows[0];
          if (existing)
            return { ...(await stateFor(c, me)), requestId: existing.id };
          const cooldown = (
            await c.query(
              "SELECT 1 FROM afterhours.play_requests WHERE ((sender_id=$1 AND recipient_id=$2) OR (sender_id=$2 AND recipient_id=$1)) AND created_at>now()-interval '24 hours' LIMIT 1",
              [me, target],
            )
          ).rows.length;
          if (cooldown)
            throw fail("You can nudge this person again tomorrow.", 429);
          const counts = (
            await c.query(
              "SELECT count(*) FILTER(WHERE created_at>now()-interval '1 hour')::int AS hourly,count(*) FILTER(WHERE status='pending' AND expires_at>now())::int AS pending FROM afterhours.play_requests WHERE sender_id=$1",
              [me],
            )
          ).rows[0];
          if (counts.hourly >= 10 || counts.pending >= 5)
            throw fail(
              "You have a few nudges out. Give people time to reply.",
              429,
            );
          const inbox = (
            await c.query(
              "SELECT count(*)::int AS n FROM afterhours.play_requests WHERE recipient_id=$1 AND status='pending' AND expires_at>now()",
              [target],
            )
          ).rows[0].n;
          if (inbox >= 20)
            throw fail(
              "This player has a few nudges waiting. Try another player for now.",
              429,
            );
          const request = (
            await c.query(
              "INSERT INTO afterhours.play_requests(sender_id,recipient_id,mode,intensity,deep,max_rounds,edition) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
              [
                me,
                target,
                config.mode,
                config.heat,
                config.deep,
                config.rounds,
                config.edition,
              ],
            )
          ).rows[0];
          return { ...(await stateFor(c, me)), requestId: request.id };
        }
      } else if (["accept", "decline", "cancel"].includes(input.action)) {
        if (!uuid(input.requestId))
          throw fail("This nudge is not available.", 404);
        const lookup = (
          await c.query(
            "SELECT sender_id,recipient_id FROM afterhours.play_requests WHERE id=$1 AND (sender_id=$2 OR recipient_id=$2)",
            [input.requestId, me],
          )
        ).rows[0];
        if (!lookup) throw fail("This nudge is not available.", 404);
        await lockPlayers(c, [lookup.sender_id, lookup.recipient_id]);
        const request = (
          await c.query(
            "SELECT * FROM afterhours.play_requests WHERE id=$1 FOR UPDATE",
            [input.requestId],
          )
        ).rows[0];
        if (
          input.action === "cancel"
            ? request.sender_id !== me
            : request.recipient_id !== me
        )
          throw fail("This nudge is not yours to answer.", 403);
        if (input.action === "accept" && request.status === "accepted")
          return stateFor(c, me);
        if (
          request.status !== "pending" ||
          new Date(request.expires_at) <= new Date()
        )
          throw fail("This nudge has ended. Ask for a new one.", 409);
        if (input.action === "accept") {
          await canMeet(c, me, request.sender_id);
          await assertAvailable(c, [me, request.sender_id]);
          const { room } = await createAccountRoom(
            c,
            request.sender_id,
            {
              mode: request.mode,
              heat: request.intensity,
              rounds: request.max_rounds,
              deep: request.deep,
              edition: request.edition,
            },
            me,
          );
          await c.query(
            "UPDATE afterhours.play_requests SET status='accepted',room_id=$2,responded_at=now() WHERE id=$1",
            [request.id, room.id],
          );
        } else
          await c.query(
            "UPDATE afterhours.play_requests SET status=$2,responded_at=now() WHERE id=$1",
            [request.id, input.action === "decline" ? "declined" : "cancelled"],
          );
      } else throw fail("Unknown nudge action.");
      return stateFor(c, me);
    }),
  );
}
