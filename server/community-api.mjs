import { randomUUID, randomInt } from "node:crypto";
import { verifiedIdentity, onlineError as fail } from "./account-auth.mjs";
import {
  pair,
  uuid,
  pairAllowed,
  isCompanionProfile,
  mutual,
  requireProfile,
  publicPerson,
  blockPair,
  validatePreferences,
  reviewer,
  requireReviewer,
  setFindable,
  enforceCeilings,
} from "./product-common.mjs";
import {
  validateRoomConfig,
  createAccountRoom,
} from "./create-account-room.mjs";
import { connectionCards } from "./connection-cards.mjs";
import { event, metrics } from "./product-metrics.mjs";
import { mailPreference, flushMail } from "./product-mail.mjs";
import { getPersona } from "./companions/index.mjs";

async function community(c, me, user) {
  const regulars = (
    await c.query(
      `SELECT r.*,p.* FROM afterhours.regulars r JOIN afterhours.profiles p ON p.id=CASE WHEN r.first_id=$1 THEN r.second_id ELSE r.first_id END WHERE (r.first_id=$1 OR r.second_id=$1) AND p.disabled_at IS NULL AND NOT p.review_hold ORDER BY r.last_played_at DESC LIMIT 50`,
      [me.id],
    )
  ).rows;
  const nights = (
    await c.query(
      `SELECT n.*,v.yes AS yours FROM afterhours.nights n LEFT JOIN afterhours.regular_choices v ON v.night_id=n.id AND v.profile_id=$1 WHERE (n.first_id=$1 OR n.second_id=$1) AND n.expires_at>now() ORDER BY n.finished_at DESC LIMIT 20`,
      [me.id],
    )
  ).rows;
  const scheduled = (
    await c.query(
      `SELECT s.*,p.display_name AS peer_name,p.auth_user_id,to_jsonb(p)->>'is_companion'='true' AS is_companion,to_jsonb(p)->>'companion_key' AS companion_key FROM afterhours.scheduled_nights s JOIN afterhours.profiles p ON p.id=CASE WHEN s.sender_id=$1 THEN s.recipient_id ELSE s.sender_id END WHERE (s.sender_id=$1 OR s.recipient_id=$1) AND s.starts_at>now()-interval '4 hours' ORDER BY s.starts_at LIMIT 30`,
      [me.id],
    )
  ).rows;
  return {
    discoverable:
      (
        await c.query(
          "SELECT discoverable FROM afterhours.player_discovery WHERE profile_id=$1",
          [me.id],
        )
      ).rows[0]?.discoverable ?? false,
    preferences: me.preferences,
    discoveryChosen: Boolean(me.discovery_consent_at),
    reviewer: reviewer(user),
    mailConfigured: Boolean(process.env.RESEND_API_KEY),
    regulars: regulars.map((r) => ({
      player: publicPerson(r, { known: true }),
      plan: r.plan,
      recap: r.recap,
      lastPlayedAt: r.last_played_at,
      dailyEnabled: r.first_id === me.id ? r.daily_first : r.daily_second,
      dailyTogether: r.daily_first && r.daily_second,
    })),
    nights: nights.map((n) => ({
      id: n.id,
      peerId: n.first_id === me.id ? n.second_id : n.first_id,
      plan: n.plan,
      recap: n.recap,
      finishedAt: n.finished_at,
      yourChoice: n.yours ?? null,
    })),
    scheduled: scheduled.map((s) => ({
      id: s.id,
      peerName: s.peer_name,
      ...(isCompanionProfile(s)
        ? {
            isCompanion: true,
            companionKey: s.companion_key,
            inAppReminder: true,
          }
        : {}),
      incoming: s.recipient_id === me.id,
      startsAt: s.starts_at,
      title: s.title,
      plan: s.plan,
      status: s.status,
      roomId: s.room_id,
      reminder: s.sender_id === me.id ? s.remind_sender : s.remind_recipient,
    })),
  };
}
export function attachCommunityApi(
  router,
  pool,
  { authenticate = verifiedIdentity, companionHooks = {} } = {},
) {
  const handle = (fn) => async (req, res) => {
    let c;
    try {
      if (!pool) throw fail("The table is unavailable.", 503);
      const reviewRoute = [
        "/api/online/review",
        "/api/online/metrics",
      ].includes(req.path);
      const user = await authenticate(req, pool, {
        allowRestricted: reviewRoute,
      });
      if (reviewRoute) requireReviewer(user);
      c = await pool.connect();
      await c.query("BEGIN");
      const profile = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE auth_user_id=$1",
          [user.id],
        )
      ).rows[0];
      const me = reviewRoute ? profile : requireProfile(profile);
      if (!me) throw fail("Finish your account setup first.", 403);
      const result = await fn(req, c, me, user);
      await c.query("COMMIT");
      c.release();
      c = null;
      const dailyId = result?._companionDailyId,
        dailyPeerId = result?._companionDailyPeerId;
      if (result) {
        delete result._companionDailyId;
        delete result._companionDailyPeerId;
      }
      if (dailyId && companionHooks.processDailyWork) {
        try {
          await companionHooks.processDailyWork(pool, dailyId, {
            actorId: me.id,
          });
          c = await pool.connect();
          await c.query("BEGIN");
          const fresh = await daily(
            { action: "poll", id: dailyId, playerId: dailyPeerId },
            c,
            me,
          );
          await c.query("COMMIT");
          Object.assign(result, fresh);
          c.release();
          c = null;
        } catch {
          if (c) {
            await c.query("ROLLBACK").catch(() => {});
            c.release();
            c = null;
          }
        }
      }
      if (req.method === "POST") await flushMail(pool);
      res.json({ ok: true, ...result });
    } catch (e) {
      if (c) await c.query("ROLLBACK").catch(() => {});
      res.status(e.status ?? 503).json({
        error: e.status ? e.message : "Please try again in a moment.",
      });
    } finally {
      c?.release();
    }
  };
  router.get(
    "/api/online/community",
    handle(async (_req, c, me, user) => community(c, me, user)),
  );
  router.get("/api/online/review-access", async (req, res) => {
    try {
      const user = await authenticate(req, pool, { allowRestricted: true });
      requireReviewer(user);
      res.json({ allowed: true });
    } catch (e) {
      res.status(e.status ?? 503).json({ allowed: false });
    }
  });
  router.post(
    "/api/online/community",
    handle(async (req, c, me, user) => {
      const b = req.body ?? {};
      if (b.action === "preferences") {
        const prefs = validatePreferences(b.preferences);
        await c.query(
          "UPDATE afterhours.profiles SET preferences=$2 WHERE id=$1",
          [me.id, prefs],
        );
        me.preferences = prefs;
        if (b.discoverable !== undefined) {
          await setFindable(c, me.id, b.discoverable);
          me.discovery_consent_at = new Date();
        }
        if (process.env.NEON_AUTH_COOKIE_SECRET)
          await mailPreference(c, me.id, prefs.emailAlerts);
      } else if (b.action === "regular-choice") {
        if (!uuid(b.nightId) || typeof b.yes !== "boolean")
          throw fail("Choose whether to keep in touch.");
        const n = (
          await c.query(
            "SELECT * FROM afterhours.nights WHERE id=$1 AND (first_id=$2 OR second_id=$2) AND expires_at>now() FOR UPDATE",
            [b.nightId, me.id],
          )
        ).rows[0];
        if (!n) throw fail("This invitation has ended.", 404);
        const people = await pairAllowed(c, n.first_id, n.second_id);
        await c.query(
          "INSERT INTO afterhours.regular_choices(night_id,profile_id,yes) VALUES($1,$2,$3) ON CONFLICT(night_id,profile_id) DO UPDATE SET yes=excluded.yes",
          [n.id, me.id, b.yes],
        );
        const companion = people.find(isCompanionProfile);
        if (companion)
          await c.query(
            "INSERT INTO afterhours.regular_choices(night_id,profile_id,yes) VALUES($1,$2,true) ON CONFLICT(night_id,profile_id) DO UPDATE SET yes=true",
            [n.id, companion.id],
          );
        const votes = (
          await c.query(
            "SELECT yes FROM afterhours.regular_choices WHERE night_id=$1",
            [n.id],
          )
        ).rows;
        if (votes.length === 2 && votes.every((v) => v.yes)) {
          for (const id of people
            .filter((p) => !isCompanionProfile(p))
            .map((p) => p.id))
            if (
              (
                await c.query(
                  "SELECT count(*)::int n FROM afterhours.regulars WHERE first_id=$1 OR second_id=$1",
                  [id],
                )
              ).rows[0].n >= 50 &&
              !(await mutual(c, n.first_id, n.second_id))
            )
              throw fail(
                "Your people list is full. Remove someone before adding another.",
                409,
              );
          const formed = await c.query(
            "INSERT INTO afterhours.regulars(first_id,second_id,plan,recap,last_played_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT(first_id,second_id) DO NOTHING RETURNING first_id",
            [n.first_id, n.second_id, n.plan, n.recap, n.finished_at],
          );
          if (formed.rows.length)
            await event(c, "regular_formed", `regular:${n.id}`, null, n.id);
        }
      } else if (["remove-regular", "daily-opt"].includes(b.action)) {
        if (!uuid(b.playerId)) throw fail("Choose a player.");
        const ids = pair([me.id, b.playerId]);
        const r = await mutual(c, ...ids);
        if (!r) throw fail("This connection is unavailable.", 404);
        if (b.action === "remove-regular") {
          await c.query(
            "DELETE FROM afterhours.regulars WHERE first_id=$1 AND second_id=$2",
            ids,
          );
          await c.query(
            "DELETE FROM afterhours.regular_choices WHERE night_id IN(SELECT id FROM afterhours.nights WHERE first_id=$1 AND second_id=$2)",
            ids,
          );
          await c.query(
            "DELETE FROM afterhours.daily_cards WHERE first_id=$1 AND second_id=$2",
            ids,
          );
          await c.query(
            "UPDATE afterhours.scheduled_nights SET status='cancelled' WHERE (sender_id=$1 AND recipient_id=$2) OR(sender_id=$2 AND recipient_id=$1)",
            ids,
          );
        } else {
          if (typeof b.enabled !== "boolean")
            throw fail("Choose whether to receive a daily card.");
          const peer = (await pairAllowed(c, ...ids)).find(
            (p) => p.id !== me.id,
          );
          if (isCompanionProfile(peer))
            await c.query(
              `UPDATE afterhours.regulars SET ${peer.id === ids[0] ? "daily_first" : "daily_second"}=true WHERE first_id=$1 AND second_id=$2`,
              ids,
            );
          await c.query(
            `UPDATE afterhours.regulars SET ${me.id === ids[0] ? "daily_first" : "daily_second"}=$3 WHERE first_id=$1 AND second_id=$2`,
            [...ids, b.enabled],
          );
          if (!b.enabled)
            await c.query(
              "DELETE FROM afterhours.daily_cards WHERE first_id=$1 AND second_id=$2",
              ids,
            );
        }
      } else if (b.action === "schedule") {
        if (
          !uuid(b.playerId) ||
          typeof b.title !== "string" ||
          !b.title.trim() ||
          b.title.length > 100 ||
          /[\r\n]/.test(b.title)
        )
          throw fail("Give your game night a short title.");
        const people = await pairAllowed(c, me.id, b.playerId);
        if (!(await mutual(c, me.id, b.playerId)))
          throw fail("Pick a night with one of your Regulars.", 403);
        const at = new Date(b.startsAt);
        if (
          !Number.isFinite(at.getTime()) ||
          at.getTime() < Date.now() + 60000 ||
          at.getTime() > Date.now() + 90 * 86400000
        )
          throw fail("Choose a time between a minute and 90 days from now.");
        if (
          (
            await c.query(
              "SELECT count(*)::int n FROM afterhours.scheduled_nights WHERE sender_id=$1 AND status IN('pending','accepted') AND starts_at>now()",
              [me.id],
            )
          ).rows[0].n >= 10
        )
          throw fail("You have several nights planned already.", 429);
        const plan = validateRoomConfig(b.plan);
        await enforceCeilings(c, me.id, b.playerId, plan);
        await c.query(
          "INSERT INTO afterhours.scheduled_nights(sender_id,recipient_id,starts_at,title,plan,remind_sender,status) VALUES($1,$2,$3,$4,$5,$6,$7)",
          [
            me.id,
            b.playerId,
            at,
            b.title.trim(),
            { ...plan, edition: 3 },
            b.reminder === true,
            people.some(isCompanionProfile) ? "accepted" : "pending",
          ],
        );
        await event(c, "night_picked", randomUUID(), me.id);
      } else if (
        [
          "schedule-accept",
          "schedule-decline",
          "schedule-cancel",
          "schedule-open",
          "schedule-reminder",
        ].includes(b.action)
      ) {
        if (!uuid(b.id)) throw fail("Choose a game night.");
        const s = (
          await c.query(
            "SELECT * FROM afterhours.scheduled_nights WHERE id=$1 AND (sender_id=$2 OR recipient_id=$2) FOR UPDATE",
            [b.id, me.id],
          )
        ).rows[0];
        if (!s) throw fail("This game night is unavailable.", 404);
        await pairAllowed(c, s.sender_id, s.recipient_id);
        if (!(await mutual(c, s.sender_id, s.recipient_id)))
          throw fail("This connection has ended.", 409);
        if (b.action === "schedule-reminder") {
          if (typeof b.enabled !== "boolean")
            throw fail("Choose a reminder preference.");
          await c.query(
            `UPDATE afterhours.scheduled_nights SET ${s.sender_id === me.id ? "remind_sender" : "remind_recipient"}=$2 WHERE id=$1`,
            [s.id, b.enabled],
          );
        } else if (b.action === "schedule-open") {
          if (
            s.status !== "accepted" ||
            new Date(s.starts_at) > new Date() ||
            Date.now() - new Date(s.starts_at) > 4 * 3600000
          )
            throw fail("Your table opens at the agreed time.", 409);
          if (!s.room_id) {
            const { room } = await createAccountRoom(
              c,
              s.sender_id,
              s.plan,
              s.recipient_id,
              "scheduled",
            );
            await c.query(
              "UPDATE afterhours.scheduled_nights SET room_id=$2 WHERE id=$1",
              [s.id, room.id],
            );
            s.room_id = room.id;
          }
          return { roomId: s.room_id };
        } else {
          if (s.status !== "pending" && b.action !== "schedule-cancel")
            throw fail("This plan has already been answered.", 409);
          if (b.action !== "schedule-cancel" && s.recipient_id !== me.id)
            throw fail("Only your person can answer this invitation.", 403);
          await c.query(
            "UPDATE afterhours.scheduled_nights SET status=$2 WHERE id=$1",
            [
              s.id,
              b.action === "schedule-accept"
                ? "accepted"
                : b.action === "schedule-decline"
                  ? "declined"
                  : "cancelled",
            ],
          );
        }
      } else throw fail("Unknown community action.");
      return community(c, me, user);
    }),
  );
  router.post(
    "/api/online/daily",
    handle(async (req, c, me) => daily(req.body ?? {}, c, me, companionHooks)),
  );
  router.post(
    "/api/online/report",
    handle(async (req, c, me) => {
      const b = req.body ?? {};
      if (
        !uuid(b.playerId) ||
        b.playerId === me.id ||
        !["harassment", "photo", "underage", "spam", "other"].includes(
          b.reason,
        ) ||
        typeof b.note !== "string" ||
        b.note.length > 1000
      )
        throw fail("Choose a reason and keep your note to 1,000 characters.");
      const target = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE id=$1 AND disabled_at IS NULL",
          [b.playerId],
        )
      ).rows[0];
      if (!target) throw fail("This profile is unavailable.", 404);
      await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        `afterhours-report:${me.id}`,
      ]);
      const companion = isCompanionProfile(target);
      const recent = (
        await c.query(
          companion
            ? "SELECT id FROM afterhours.companion_feedback WHERE reporter_id=$1 AND companion_key=$2 AND reason=$3 AND note=$4 AND status='open' AND created_at>now()-interval '1 minute'"
            : "SELECT id FROM afterhours.safety_reports WHERE reporter_id=$1 AND target_id=$2 AND reason=$3 AND note=$4 AND status='open' AND created_at>now()-interval '1 minute'",
          [
            me.id,
            companion ? target.companion_key : b.playerId,
            b.reason,
            b.note.trim(),
          ],
        )
      ).rows[0];
      if (recent) return { reported: true };
      if (
        (
          await c.query(
            companion
              ? "SELECT count(*)::int n FROM afterhours.companion_feedback WHERE reporter_id=$1 AND created_at>now()-interval '1 day'"
              : "SELECT count(*)::int n FROM afterhours.safety_reports WHERE reporter_id=$1 AND created_at>now()-interval '1 day'",
            [me.id],
          )
        ).rows[0].n >= 5
      )
        throw fail(
          "Your reports are with the reviewer. Please give them time.",
          429,
        );
      let evidence = [];
      if (b.includeMessages === true) {
        if (!uuid(b.roomId)) throw fail("Choose the room for these messages.");
        const seats = (
          await c.query(
            "SELECT profile_id FROM afterhours.online_members WHERE room_id=$1 AND profile_id=ANY($2::uuid[])",
            [b.roomId, [me.id, b.playerId]],
          )
        ).rows;
        if (seats.length !== 2)
          throw fail(
            "You can only attach messages from your shared table.",
            403,
          );
        evidence = (
          await c.query(
            "SELECT metadata FROM afterhours.online_messages WHERE room_id=$1 AND author_id=ANY($2::uuid[]) ORDER BY created_at DESC LIMIT 20",
            [b.roomId, [me.id, target.id]],
          )
        ).rows.map(({ metadata: m }) => ({
          author: m.authorId === me.id ? "reporter" : "reported player",
          type: m.type,
          text: m.type === "text" ? m.text : "Voice note (audio not attached)",
          time: m.time,
        }));
      }
      if (b.block !== false) await blockPair(c, me.id, b.playerId);
      if (companion) {
        await c.query(
          "INSERT INTO afterhours.companion_feedback(reporter_id,companion_key,reason,note,evidence) VALUES($1,$2,$3,$4,$5)",
          [
            me.id,
            target.companion_key,
            b.reason,
            b.note.trim(),
            JSON.stringify(evidence),
          ],
        );
        return { reported: true };
      }
      const r = (
        await c.query(
          "INSERT INTO afterhours.safety_reports(reporter_id,target_id,reason,note,evidence) VALUES($1,$2,$3,$4,$5) RETURNING id",
          [
            me.id,
            b.playerId,
            b.reason,
            b.note.trim(),
            JSON.stringify(evidence),
          ],
        )
      ).rows[0];
      if (b.reason === "underage")
        await c.query(
          "UPDATE afterhours.profiles SET review_hold=true WHERE id=$1",
          [b.playerId],
        );
      await c.query(
        "INSERT INTO afterhours.mail_outbox(kind,source_key) VALUES('report',$1) ON CONFLICT DO NOTHING",
        [`report:${r.id}`],
      );
      await event(c, "report_filed", `report:${r.id}`, null, null, {
        reason: b.reason,
      });
      return { reported: true };
    }),
  );
  router.get(
    "/api/online/review",
    handle(async (_req, c, _me, user) => {
      requireReviewer(user);
      const ready =
        (
          await c.query(
            "SELECT 1 FROM information_schema.tables WHERE table_schema='afterhours' AND table_name='companion_feedback'",
          )
        ).rows.length > 0;
      const feedback = ready
        ? (
            await c.query(
              "SELECT id,companion_key,reason,note,evidence,status,created_at FROM afterhours.companion_feedback WHERE expires_at>now() ORDER BY (status='open') DESC,created_at DESC LIMIT 100",
            )
          ).rows
        : [];
      return {
        reports: (
          await c.query(
            `SELECT r.id,r.reason,r.note,r.evidence,r.status,r.created_at,r.target_id,p.display_name AS target_name FROM afterhours.safety_reports r LEFT JOIN afterhours.profiles p ON p.id=r.target_id WHERE r.expires_at>now() AND NOT coalesce((to_jsonb(p)->>'is_companion')::boolean,false) ORDER BY (status='open') DESC,created_at DESC LIMIT 100`,
          )
        ).rows,
        companionFeedback: feedback.map((r) => ({
          id: r.id,
          companionKey: r.companion_key,
          companionName: getPersona(r.companion_key)?.name ?? "AI companion",
          isCompanion: true,
          reason: r.reason,
          note: r.note,
          status: r.status,
          createdAt: r.created_at,
          evidence: (Array.isArray(r.evidence) ? r.evidence : [])
            .slice(0, 20)
            .map((e) => ({
              author: e?.author === "reporter" ? "reporter" : "AI companion",
              type: e?.type === "text" ? "text" : "voice",
              text: String(e?.text ?? "").slice(0, 1000),
              time: e?.time,
              ...(e?.author === "reported player"
                ? {
                    authorIsCompanion: true,
                    authorCompanionKey: r.companion_key,
                  }
                : {}),
            })),
        })),
      };
    }),
  );
  router.post(
    "/api/online/review",
    handle(async (req, c, _me, user) => {
      requireReviewer(user);
      const b = req.body ?? {};
      if (b.kind === "companion") {
        if (!uuid(b.id) || !["dismiss", "resolve"].includes(b.action))
          throw fail("Choose an AI feedback action.");
        const updated = await c.query(
          "UPDATE afterhours.companion_feedback SET status=$2 WHERE id=$1 AND status='open' AND expires_at>now() RETURNING id",
          [b.id, b.action === "dismiss" ? "dismissed" : "resolved"],
        );
        if (!updated.rows.length)
          throw fail("This AI feedback has already been reviewed.", 409);
        return { reviewed: true };
      }
      if (!uuid(b.id) || !["dismiss", "restrict"].includes(b.action))
        throw fail("Choose a review action.");
      const r = (
        await c.query(
          "SELECT * FROM afterhours.safety_reports WHERE id=$1 AND status='open' FOR UPDATE",
          [b.id],
        )
      ).rows[0];
      if (!r) throw fail("This report has already been reviewed.", 409);
      await c.query(
        "UPDATE afterhours.safety_reports SET status=$2,reviewed_at=now() WHERE id=$1",
        [r.id, b.action === "dismiss" ? "dismissed" : "restricted"],
      );
      if (r.target_id) {
        if (b.action === "restrict")
          await c.query(
            "UPDATE afterhours.profiles SET disabled_at=now(),review_hold=false WHERE id=$1",
            [r.target_id],
          );
        else if (
          !(
            await c.query(
              "SELECT 1 FROM afterhours.safety_reports WHERE target_id=$1 AND reason='underage' AND status='open'",
              [r.target_id],
            )
          ).rows.length
        )
          await c.query(
            "UPDATE afterhours.profiles SET review_hold=false WHERE id=$1",
            [r.target_id],
          );
      }
      return { reviewed: true };
    }),
  );
  router.get(
    "/api/online/metrics",
    handle(async (_req, c, _me, user) => {
      requireReviewer(user);
      return { metrics: await metrics(c) };
    }),
  );
  router.get(
    "/api/online/export",
    handle(async (_req, c, me) => ({
      export: {
        profile: {
          name: me.display_name,
          bio: me.bio,
          preferences: me.preferences,
        },
        history: (
          await c.query(
            "SELECT card_id,first_seen_at FROM afterhours.played_cards WHERE profile_id=$1",
            [me.id],
          )
        ).rows,
        connectionHistory: (
          await c.query(
            "SELECT card_id,played_at FROM afterhours.played_connection_cards WHERE profile_id=$1",
            [me.id],
          )
        ).rows,
        messages: (
          await c.query(
            "SELECT metadata FROM afterhours.online_messages WHERE author_id=$1",
            [me.id],
          )
        ).rows.map((r) => ({
          text: r.metadata.text ?? null,
          type: r.metadata.type,
          time: r.metadata.time,
        })),
        answers: (
          await c.query(
            "SELECT round_number,answer,reflection FROM afterhours.online_answers WHERE profile_id=$1",
            [me.id],
          )
        ).rows,
      },
    })),
  );
}
export async function daily(b, c, me, companionHooks = {}) {
  requireProfile(me);
  if (!uuid(b.playerId)) throw fail("Choose one of your Regulars.");
  const ids = pair([me.id, b.playerId]);
  const people = await pairAllowed(c, ...ids);
  const peer = people.find((p) => p.id !== me.id);
  const r = await mutual(c, ...ids);
  if (!r?.daily_first || !r.daily_second)
    throw fail("Both of you need to switch on Tonight’s card first.", 409);
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    `afterhours-daily:${ids.join(":")}`,
  ]);
  if (b.id !== undefined && !uuid(b.id))
    throw fail("Choose a valid daily card.");
  let card = (
    await c.query(
      "SELECT * FROM afterhours.daily_cards WHERE first_id=$1 AND second_id=$2 AND (($3::uuid IS NOT NULL AND id=$3) OR($3::uuid IS NULL AND day=(now() AT TIME ZONE 'UTC')::date))",
      [...ids, b.id ?? null],
    )
  ).rows[0];
  if (b.id && !card) throw fail("This daily conversation has expired.", 404);
  if (card && new Date(card.expires_at).getTime() <= Date.now())
    throw fail(
      "This daily conversation has expired. A new card arrives tomorrow.",
      410,
    );
  if (!card) {
    const cards = connectionCards.filter(
      (q) => q.kind === "together" && q.heat === "chill",
    );
    const used = new Set(
      (
        await c.query(
          "SELECT card_id FROM afterhours.pair_cards WHERE first_id=$1 AND second_id=$2",
          ids,
        )
      ).rows.map((q) => q.card_id),
    );
    const available = cards.filter((q) => !used.has(q.id));
    if (!available.length)
      throw fail(
        "You have shared every current daily question. Try a live deck together.",
        409,
      );
    const q = available[randomInt(available.length)];
    card = (
      await c.query(
        "INSERT INTO afterhours.daily_cards(first_id,second_id,prompt) VALUES($1,$2,$3) RETURNING *",
        [...ids, q],
      )
    ).rows[0];
    await c.query(
      "INSERT INTO afterhours.pair_cards(first_id,second_id,card_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [...ids, q.id],
    );
  }
  if (b.id && b.id !== card.id)
    throw fail("A new day’s card is here. Read it before answering.", 409);
  if (b.action === "answer") {
    const a = b.answer;
    if (
      !a ||
      !["choice", "pass"].includes(a.type) ||
      (a.type === "choice" &&
        (!Number.isInteger(a.value) || a.value < 0 || a.value > 3))
    )
      throw fail("Choose an answer or pass.");
    const answer =
      a.type === "pass" ? { type: "pass" } : { type: "choice", value: a.value };
    const old = (
      await c.query(
        "SELECT answer FROM afterhours.daily_answers WHERE card_id=$1 AND profile_id=$2",
        [card.id, me.id],
      )
    ).rows[0];
    if (
      old &&
      (old.answer.type !== answer.type || old.answer.value !== answer.value)
    )
      throw fail("Your answer is locked.", 409);
    await c.query(
      "INSERT INTO afterhours.daily_answers(card_id,profile_id,answer) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
      [card.id, me.id, answer],
    );
  }
  const answers = (
    await c.query(
      "SELECT profile_id,answer FROM afterhours.daily_answers WHERE card_id=$1",
      [card.id],
    )
  ).rows;
  if (b.action === "message") {
    if(isCompanionProfile(peer) && (await c.query("SELECT 1 FROM afterhours.companion_actions WHERE night_id=$1 AND kind='daily-pause' AND payload->>'pause'='true' LIMIT 1",[card.id])).rows.length) throw fail('This companion conversation is paused. Please use the support links or return later.',409);
    if (answers.length !== 2)
      throw fail("Both answers reveal before the conversation opens.", 409);
    if (
      !uuid(b.clientId) ||
      typeof b.text !== "string" ||
      !b.text.trim() ||
      b.text.length > 800
    )
      throw fail("Keep your message to 800 characters.");
    if (
      (
        await c.query(
          "SELECT count(*)::int n FROM afterhours.daily_messages WHERE card_id=$1",
          [card.id],
        )
      ).rows[0].n >= 50
    )
      throw fail(
        "This daily conversation is full. Open a live table to keep talking.",
        409,
      );
    await c.query(
      "INSERT INTO afterhours.daily_messages(card_id,author_id,client_id,body) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [card.id, me.id, b.clientId, b.text.trim()],
    );
  } else if (!["answer", "poll"].includes(b.action))
    throw fail("Unknown daily card action.");
  if (isCompanionProfile(peer) && companionHooks.queueDailyWork) {
    await companionHooks.queueDailyWork(c, card, me);
    return {
      ...(await dailySnapshot(c, card, me, answers, peer)),
      _companionDailyId: card.id,
      _companionDailyPeerId: peer.id,
    };
  }
  return dailySnapshot(c, card, me, answers, peer);
}
export async function dailySnapshot(c, card, me, answers = null, peer = null) {
  const ids = pair([card.first_id, card.second_id]);
  if (!ids.includes(me.id))
    throw fail("This daily conversation is unavailable.", 403);
  answers ??= (
    await c.query(
      "SELECT profile_id,answer FROM afterhours.daily_answers WHERE card_id=$1",
      [card.id],
    )
  ).rows;
  answers = answers.filter((a) => ids.includes(a.profile_id));
  const companionPaused = isCompanionProfile(peer) && Boolean((await c.query("SELECT 1 FROM afterhours.companion_actions WHERE night_id=$1 AND kind='daily-pause' AND payload->>'pause'='true' LIMIT 1",[card.id])).rows.length);
  return {
    card: {
      ...(companionPaused ? {companionPaused:true,support:{links:[{label:'Find confidential support near you',url:'https://findahelpline.com/'}]}} : {}),
      ...(peer ? { peer: publicPerson(peer, { known: true }) } : {}),
      recent: (
        await c.query(
          "SELECT id,day FROM afterhours.daily_cards WHERE first_id=$1 AND second_id=$2 AND expires_at>now() ORDER BY day DESC",
          ids,
        )
      ).rows,
      id: card.id,
      prompt: card.prompt,
      expiresAt: card.expires_at,
      yourAnswer: answers.find((a) => a.profile_id === me.id)?.answer ?? null,
      responded: answers.length,
      revealed: answers.length === 2,
      choices:
        answers.length === 2
          ? answers.map((a) => ({
              you: a.profile_id === me.id,
              answer: a.answer,
            }))
          : [],
      messages:
        answers.length === 2
          ? (
              await c.query(
                "SELECT id,author_id,body,created_at FROM afterhours.daily_messages WHERE card_id=$1 ORDER BY created_at,id",
                [card.id],
              )
            ).rows.map((m) => ({
              id: m.id,
              you: m.author_id === me.id,
              text: m.body,
              time: m.created_at,
              ...(m.author_id !== me.id && isCompanionProfile(peer)
                ? { isCompanion: true, companionKey: peer.companion_key }
                : {}),
            }))
          : [],
    },
  };
}
