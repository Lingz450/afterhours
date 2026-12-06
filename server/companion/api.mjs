import { verifiedIdentity, onlineError as fail } from "../account-auth.mjs";
import {
  requireProfile,
  requireReviewer,
  pair,
  enforceGroupCeilings,
  uuid,
} from "../product-common.mjs";
import { createAccountRoom } from "../create-account-room.mjs";
import { publicPersonas, getPersona } from "../companions/index.mjs";
import {
  companionEnabled,
  companionConfigured,
  companionSchemaReady,
  companionId,
} from "./config.mjs";
import {
  ensureRelationship,
  memoryView,
  forgetMemories,
  setMemorySettings,
} from "./memory.mjs";
import { budgetLimits } from "./budget.mjs";

const isAI = (p) => p.isCompanion === true;
export function attachCompanionApi(
  router,
  pool,
  {
    authenticate = verifiedIdentity,
    hooks,
    membersFor,
    snapshot,
    performAction,
  } = {},
) {
  const handle = (fn) => async (req, res) => {
    let c;
    try {
      if (!pool) throw fail("The table is unavailable.", 503);
      const user = await authenticate(req, pool);
      c = await pool.connect();
      await c.query("BEGIN");
      const me = requireProfile(
        (
          await c.query(
            "SELECT * FROM afterhours.profiles WHERE auth_user_id=$1",
            [user.id],
          )
        ).rows[0],
      );
      if (me.is_companion) throw fail("Sign in with your own account.", 403);
      const ready = await companionSchemaReady(c);
      if (!ready && req.method !== "GET")
        throw fail("Companions are not available yet.", 503);
      const result = await fn(req, c, me, user, ready);
      await c.query("COMMIT");
      c.release();
      c = null;
      if (result.room && hooks?.processRoomWork) {
        await hooks.processRoomWork(pool, result.room.id, { actorId: me.id });
        c = await pool.connect();
        const room = (
          await c.query(
            "SELECT r.* FROM afterhours.online_rooms r JOIN afterhours.online_members m ON m.room_id=r.id WHERE r.id=$1 AND m.profile_id=$2 AND m.active",
            [result.room.id, me.id],
          )
        ).rows[0];
        if (room) result.room = await snapshot(c, room, me.id);
        c.release();
        c = null;
      }
      res.json({ ok: true, ...result });
    } catch (e) {
      if (c) await c.query("ROLLBACK").catch(() => {});
      res.status(e.status ?? 503).json({
        error: e.status
          ? e.message
          : "Companions are taking a moment. Try again.",
      });
    } finally {
      c?.release();
    }
  };
  router.get(
    "/api/online/companions",
    handle(async (_req, c, me, _user, ready) => ({
      enabled: ready && companionEnabled(),
      configured: ready && companionConfigured(),
      personas: publicPersonas(),
      relationships: ready
        ? (
            await c.query(
              'SELECT companion_key AS "companionKey",memory_enabled AS "memoryEnabled",share_memories AS "shareAcrossCompanions",nights_played AS "nightsPlayed",last_played AS "lastPlayed",blocked_at IS NOT NULL AS blocked FROM afterhours.companion_relationships WHERE profile_id=$1 ORDER BY first_met',
              [me.id],
            )
          ).rows.map((r) => ({
            ...r,
            name: getPersona(r.companionKey)?.name,
            profileId: companionId(r.companionKey),
          }))
        : [],
    })),
  );
  const memoryKey = (req) => {
    const key = req.body?.companionKey ?? req.query.companionKey;
    if (!getPersona(key)) throw fail("Choose a companion.");
    return key;
  };
  const changeMemory = async (req, c, me) => {
    const key = memoryKey(req),
      b = req.body;
    if (b.action === "settings") return setMemorySettings(c, me.id, key, b);
    if (!["delete", "forget"].includes(b.action))
      throw fail("Choose a memory action.");
    if (b.memoryId !== undefined && !uuid(b.memoryId))
      throw fail("Choose a valid memory.");
    return forgetMemories(c, me.id, key, b.memoryId ?? null);
  };
  router.get(
    "/api/online/companion-memory",
    handle(async (req, c, me, _u, ready) => {
      if (!ready) throw fail("Companions are not available yet.", 503);
      return memoryView(c, me.id, memoryKey(req));
    }),
  );
  router.post("/api/online/companion-memory", handle(changeMemory));
  router.post(
    "/api/online/companions",
    handle(async (req, c, me) => {
      const b = req.body ?? {};
      if (["settings", "forget"].includes(b.action))
        return changeMemory(req, c, me);
      if (["create", "add"].includes(b.action) && !companionConfigured())
        throw fail(
          "Companions are not configured yet. You can still play with friends.",
          503,
        );
      if (b.action === "create") {
        const key = memoryKey(req),
          id = companionId(key);
        const relationship = await ensureRelationship(c, me.id, key, {
          memoryEnabled: b.memoryEnabled === true,
        });
        if (relationship.blocked_at)
          throw fail("This companion is blocked.", 403);
        if (
          typeof b.memoryEnabled === "boolean" &&
          b.memoryEnabled !== relationship.memory_enabled
        )
          await setMemorySettings(c, me.id, key, {
            memoryEnabled: b.memoryEnabled,
          });
        const config = { ...b.config, edition: 3 };
        await enforceGroupCeilings(c, [me.id, id], config);
        const { room, invite } = await createAccountRoom(
          c,
          me.id,
          config,
          id,
          "companion",
        );
        const ids = pair([me.id, id]);
        await c.query(
          `INSERT INTO afterhours.regulars(first_id,second_id,plan,recap) VALUES($1,$2,$3,'{}') ON CONFLICT(first_id,second_id) DO UPDATE SET plan=excluded.plan`,
          [...ids, config],
        );
        await hooks.queueRoomWork(c, room, await membersFor(c, room.id));
        return { room: await snapshot(c, room, me.id), invite };
      }
      if (!uuid(b.roomId)) throw fail("Choose a valid room.");
      const room = (
        await c.query(
          "SELECT * FROM afterhours.online_rooms WHERE id=$1 AND expires_at>now() AND status<>'closed' FOR UPDATE",
          [b.roomId],
        )
      ).rows[0];
      if (!room) throw fail("This room is unavailable.", 404);
      const members = await membersFor(c, room.id, me.id);
      if (!members.some((m) => m.id === me.id))
        throw fail("Take a seat in this room first.", 403);
      const member = members.find(isAI);
      if (b.action === "request-remove") {
        if (!member) throw fail("There is no companion in this room.", 409);
        room.extras.companion = {
          ...room.extras.companion,
          removeRequested: true,
        };
      } else {
        if (room.host_profile_id !== me.id)
          throw fail("Only the host can change the companion seat.", 403);
        if (b.action === "add") {
          const key = memoryKey(req),
            id = companionId(key);
          if (member && member.id !== id)
            throw fail("Remove the current companion first.", 409);
          if (!member && members.length >= (room.mode === "bothsides" ? 2 : 8))
            throw fail("This table is full.", 409);
          if (
            (b.warmup !== undefined && typeof b.warmup !== "boolean") ||
            (b.keepOnJoin !== undefined && typeof b.keepOnJoin !== "boolean")
          )
            throw fail("Check the warm-up settings.");
          await enforceGroupCeilings(
            c,
            [...members.filter((m) => !isAI(m)).map((m) => m.id), id],
            { heat: room.intensity },
          );
          for (const human of members.filter((m) => !isAI(m)))
            if (
              (
                await ensureRelationship(
                  c,
                  human.id,
                  key,
                  human.id === me.id
                    ? { memoryEnabled: b.memoryEnabled === true }
                    : {},
                )
              ).blocked_at
            )
              throw fail("A player has blocked this companion.", 403);
          if (typeof b.memoryEnabled === "boolean")
            await setMemorySettings(c, me.id, key, {
              memoryEnabled: b.memoryEnabled,
            });
          if (!member) {
            // Inactive seats still participate in UNIQUE(room_id,seat).
            // Use the same monotonic allocation as normal invitation joins.
            const lastSeat = (
              await c.query(
                "SELECT max(seat)::int AS seat FROM afterhours.online_members WHERE room_id=$1",
                [room.id],
              )
            ).rows[0]?.seat;
            const seat = (lastSeat ?? -1) + 1;
            await c.query(
              `INSERT INTO afterhours.online_members(room_id,profile_id,seat,joined_round) VALUES($1,$2,$3,$4) ON CONFLICT(room_id,profile_id) DO UPDATE SET active=true,seat=excluded.seat,joined_round=excluded.joined_round,seen_at=now()`,
              [
                room.id,
                id,
                seat,
                room.status === "playing" ? room.round_number : 0,
              ],
            );
          }
          room.extras.companion = {
            ...(member ? room.extras.companion : {}),
            key,
            profileId: id,
            status: "idle",
            warmup: b.warmup === true,
            keepOnJoin: b.keepOnJoin !== false,
            removeRequested: false,
          };
        } else if (b.action === "remove") {
          if (!member) throw fail("There is no companion in this room.", 409);
          // Normal group removal preserves the night and deals past the current
          // card when enough humans remain; warm-up handoff has its own reset.
          await hooks.removeCompanion(c, room, me);
        } else throw fail("Choose a companion action.");
      }
      await c.query(
        "UPDATE afterhours.online_rooms SET extras=$2,revision=revision+1 WHERE id=$1",
        [room.id, room.extras],
      );
      await hooks.queueRoomWork(c, room, await membersFor(c, room.id));
      return { room: await snapshot(c, room, me.id) };
    }),
  );
  router.get(
    "/api/online/companion-usage",
    handle(async (_req, c, _me, user, ready) => {
      requireReviewer(user);
      if (!ready) throw fail("Companions are not available yet.", 503);
      const columns = `count(*)::int AS calls,coalesce(sum(cost_microusd),0)::float8/1000000 AS "costUsd",coalesce(sum(reserved_microusd) FILTER(WHERE status IN('reserved','uncertain')),0)::float8/1000000 AS "reservedUsd"`;
      const totals = (
        await c.query(
          `SELECT ${columns} FROM afterhours.companion_usage WHERE created_at>=date_trunc('month',now() AT TIME ZONE 'UTC')`,
        )
      ).rows[0];
      const grouped = async (field) =>
        (
          await c.query(
            `SELECT ${field},${columns} FROM afterhours.companion_usage WHERE created_at>=now()-interval '31 days' GROUP BY 1 ORDER BY 1`,
          )
        ).rows;
      const daily = await grouped(
        "to_char(created_at AT TIME ZONE 'UTC','YYYY-MM-DD') AS day",
      );
      return {
        totals,
        daily,
        models: await grouped("model"),
        purposes: await grouped("purpose"),
        projectedMonthlyUsd: (totals.costUsd / new Date().getUTCDate()) * 30,
        limits: budgetLimits(),
      };
    }),
  );
  // These are intentionally injected by the existing server rather than creating
  // another action executor or a separate authentication path.
  void performAction;
}
