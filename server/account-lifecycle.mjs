import { createHash, createHmac, randomBytes } from "node:crypto";
import { verifiedIdentity, onlineError as fail } from "./account-auth.mjs";
import { requireReviewer } from "./product-common.mjs";
import { flushSupportMail } from "./support-mail.mjs";
const hash = (v) => createHash("sha256").update(v).digest("hex");
export async function eraseProfile(c, id) {
  if (
    (
      await c.query(
        "SELECT to_regclass('afterhours.companion_feedback') AS name",
      )
    ).rows[0]?.name
  )
    await c.query(
      "UPDATE afterhours.companion_feedback SET note='',evidence='[]' WHERE reporter_id=$1",
      [id],
    );
  await c.query(
    "DELETE FROM afterhours.product_events WHERE cohort_key IN(SELECT key FROM afterhours.cohort_keys WHERE profile_id=$1)",
    [id],
  );
  await c.query(
    "DELETE FROM afterhours.online_rooms r WHERE r.host_profile_id=$1 OR EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND m.profile_id=$1)",
    [id],
  );
  await c.query("DELETE FROM afterhours.messages WHERE author_profile_id=$1", [
    id,
  ]);
  await c.query("DELETE FROM afterhours.rooms WHERE owner_profile_id=$1", [id]);
  await c.query("DELETE FROM afterhours.profiles WHERE id=$1", [id]);
}
export function attachAccountLifecycle(router, pool) {
  router.post("/api/online/delete-intent", async (req, res) => {
    try {
      const u = await verifiedIdentity(req, pool);
      if (req.body?.confirm !== "DELETE MY ACCOUNT")
        throw fail("Type DELETE MY ACCOUNT to confirm.");
      const p = (
        await pool.query(
          "SELECT id FROM afterhours.profiles WHERE auth_user_id=$1",
          [u.id],
        )
      ).rows[0];
      if (!p) throw fail("No profile to remove.", 404);
      const token = randomBytes(32).toString("base64url");
      await pool.query(
        "INSERT INTO afterhours.deletion_intents(token_hash,profile_id,auth_user_id) VALUES($1,$2,$3) ON CONFLICT(profile_id) DO UPDATE SET token_hash=$1,expires_at=now()+interval '15 minutes'",
        [hash(token), p.id, u.id],
      );
      res.json({ token });
    } catch (e) {
      res
        .status(e.status ?? 503)
        .json({ error: e.status ? e.message : "Please try again." });
    }
  });
  router.post("/api/account/deletion-complete", async (req, res) => {
    let c;
    try {
      const token = req.body?.token;
      if (typeof token !== "string" || token.length > 100)
        throw fail("This deletion link is unavailable.");
      c = await pool.connect();
      await c.query("BEGIN");
      const i = (
        await c.query(
          "SELECT * FROM afterhours.deletion_intents WHERE token_hash=$1 AND expires_at>now() FOR UPDATE",
          [hash(token)],
        )
      ).rows[0];
      if (!i) throw fail("Sign in again to request account deletion.", 409);
      if (
        (
          await c.query('SELECT 1 FROM neon_auth."user" WHERE id=$1', [
            i.auth_user_id,
          ])
        ).rows.length
      )
        throw fail("Complete the account provider’s confirmation first.", 409);
      await eraseProfile(c, i.profile_id);
      await c.query("COMMIT");
      res.json({ deleted: true });
    } catch (e) {
      if (c) await c.query("ROLLBACK").catch(() => {});
      res.status(e.status ?? 503).json({
        error: e.status
          ? e.message
          : "Your sign-in was removed. Profile cleanup will retry; contact support if this persists.",
      });
    } finally {
      c?.release();
    }
  });
  router.post("/api/contact", async (req, res) => {
    try {
      const b = req.body ?? {};
      if (b.website) return res.json({ received: true });
      if (
        typeof b.email !== "string" ||
        b.email.length > 254 ||
        !/^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(b.email.trim()) ||
        typeof b.message !== "string" ||
        !b.message.trim() ||
        b.message.length > 2000
      )
        throw fail("Enter your email and a message of up to 2,000 characters.");
      if (!pool || !process.env.NEON_AUTH_COOKIE_SECRET)
        throw fail("Contact is temporarily unavailable.", 503);
      const ip = req.headers["x-vercel-forwarded-for"] ?? req.ip ?? "unknown";
      const key = createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET)
        .update(
          `contact:${String(ip).slice(0, 100)}:${new Date().toISOString().slice(0, 10)}`,
        )
        .digest("hex");
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          key,
        ]);
        if (
          (
            await c.query(
              "SELECT count(*)::int n FROM afterhours.support_messages WHERE spam_key=$1 AND created_at>now()-interval '1 day'",
              [key],
            )
          ).rows[0].n >= 3
        )
          throw fail(
            "Your messages are with us. Please try again tomorrow.",
            429,
          );
        await c.query(
          "INSERT INTO afterhours.support_messages(email,message,spam_key) VALUES($1,$2,$3)",
          [b.email.trim(), b.message.trim(), key],
        );
        await c.query("COMMIT");
      } catch (e) {
        await c.query("ROLLBACK");
        throw e;
      } finally {
        c.release();
      }
      await flushSupportMail(pool);
      res.json({ received: true });
    } catch (e) {
      res
        .status(e.status ?? 503)
        .json({ error: e.status ? e.message : "Please try again later." });
    }
  });
  router.get("/api/online/support", async (req, res) => {
    try {
      const u = await verifiedIdentity(req, pool);
      requireReviewer(u);
      res.json({
        messages: (
          await pool.query(
            "SELECT id,email,message,created_at,resolved_at FROM afterhours.support_messages WHERE expires_at>now() ORDER BY created_at DESC LIMIT 100",
          )
        ).rows,
      });
    } catch (e) {
      res
        .status(e.status ?? 503)
        .json({ error: e.status ? e.message : "Please try again." });
    }
  });
  router.post("/api/online/support", async (req, res) => {
    try {
      const u = await verifiedIdentity(req, pool);
      requireReviewer(u);
      await pool.query(
        "UPDATE afterhours.support_messages SET resolved_at=now() WHERE id=$1",
        [req.body?.id],
      );
      res.json({ resolved: true });
    } catch (e) {
      res
        .status(e.status ?? 503)
        .json({ error: e.status ? e.message : "Please try again." });
    }
  });
}
export async function productCleanup(pool) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query(
      "UPDATE afterhours.product_events SET cohort_key=NULL WHERE cohort_key IN(SELECT key FROM afterhours.cohort_keys WHERE expires_at<now())",
    );
    await c.query("DELETE FROM afterhours.cohort_keys WHERE expires_at<now()");
    if (
      (
        await c.query(
          "SELECT to_regclass('afterhours.companion_feedback') AS name",
        )
      ).rows[0]?.name
    ) {
      await c.query(
        "DELETE FROM afterhours.companion_feedback WHERE expires_at<now()",
      );
      await c.query(
        "DELETE FROM afterhours.companion_usage WHERE created_at<now()-interval '90 days'",
      );
      await c.query(
        "DELETE FROM afterhours.companion_budget_buckets WHERE expires_at<now()",
      );
      await c.query(
        "DELETE FROM afterhours.companion_actions WHERE room_id IS NULL AND created_at<now()-interval '7 days'",
      );
    }
    await c.query(
      "INSERT INTO afterhours.event_totals(day,event,count) SELECT created_at::date,event,count(*) FROM afterhours.product_events WHERE created_at<now()-interval '90 days' GROUP BY created_at::date,event ON CONFLICT(day,event) DO UPDATE SET count=event_totals.count+excluded.count",
    );
    await c.query(
      "DELETE FROM afterhours.product_events WHERE created_at<now()-interval '90 days'",
    );
    for (const table of [
      "daily_cards",
      "nights",
      "safety_reports",
      "support_messages",
    ])
      await c.query(`DELETE FROM afterhours.${table} WHERE expires_at<now()`);
    await c.query(
      "DELETE FROM afterhours.mail_outbox WHERE created_at<now()-interval '30 days'",
    );
    const deletions = (
      await c.query(
        'SELECT d.* FROM afterhours.deletion_intents d WHERE NOT EXISTS(SELECT 1 FROM neon_auth."user" u WHERE u.id::text=d.auth_user_id) FOR UPDATE',
      )
    ).rows;
    for (const d of deletions) await eraseProfile(c, d.profile_id);
    await c.query(
      "DELETE FROM afterhours.deletion_intents WHERE expires_at<now()",
    );
    await c.query(
      "INSERT INTO afterhours.mail_outbox(recipient_id,peer_id,kind,source_key) SELECT seats.who,seats.peer,'daily','daily:'||(now() AT TIME ZONE 'UTC')::date::text||':'||seats.who::text||':'||seats.peer::text FROM afterhours.regulars r CROSS JOIN LATERAL(VALUES(r.first_id,r.second_id),(r.second_id,r.first_id)) seats(who,peer) JOIN afterhours.profiles recipient ON recipient.id=seats.who JOIN afterhours.profiles peer ON peer.id=seats.peer WHERE r.daily_first AND r.daily_second AND recipient.auth_user_id IS NOT NULL AND peer.auth_user_id IS NOT NULL AND NOT coalesce((to_jsonb(recipient)->>'is_companion')::boolean,false) AND NOT coalesce((to_jsonb(peer)->>'is_companion')::boolean,false) ON CONFLICT DO NOTHING",
    );
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
