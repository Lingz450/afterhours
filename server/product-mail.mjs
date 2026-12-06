import { createHash, createHmac } from "node:crypto";
const hash = (v) => createHash("sha256").update(v).digest("hex");
export const unsubscribeToken = (id) =>
  createHmac("sha256", process.env.NEON_AUTH_COOKIE_SECRET)
    .update(`afterhours-notifications:${id}`)
    .digest("base64url");
export async function mailPreference(c, id, enabled) {
  const token = unsubscribeToken(id);
  await c.query(
    "INSERT INTO afterhours.mail_preferences(profile_id,unsubscribe_hash,enabled) VALUES($1,$2,$3) ON CONFLICT(profile_id) DO UPDATE SET enabled=$3",
    [id, hash(token), enabled],
  );
}
export async function queueReminders(c) {
  await c.query(`INSERT INTO afterhours.mail_outbox(recipient_id,peer_id,kind,source_key,due_at)
 SELECT who,peer,'reminder','reminder:'||s.id::text||':'||who::text,s.starts_at-interval '1 hour'
 FROM afterhours.scheduled_nights s CROSS JOIN LATERAL(VALUES(s.sender_id,s.recipient_id,s.remind_sender),(s.recipient_id,s.sender_id,s.remind_recipient)) AS seats(who,peer,remind)
 JOIN afterhours.profiles recipient ON recipient.id=seats.who JOIN afterhours.profiles other_person ON other_person.id=seats.peer
 WHERE recipient.auth_user_id IS NOT NULL AND other_person.auth_user_id IS NOT NULL AND NOT coalesce((to_jsonb(recipient)->>'is_companion')::boolean,false) AND NOT coalesce((to_jsonb(other_person)->>'is_companion')::boolean,false) AND s.status='accepted' AND seats.remind AND s.starts_at>now()+interval '1 hour' AND s.starts_at<now()+interval '25 hours' ON CONFLICT DO NOTHING`);
}
async function eligible(c, row) {
  if (row.kind === "report") {
    if (
      !(
        await c.query(
          "SELECT 1 FROM afterhours.safety_reports WHERE id=$1 AND status='open' AND created_at>now()-interval '90 days'",
          [row.source_key.split(":")[1]],
        )
      ).rows.length
    )
      return null;
    return {
      email: (process.env.AFTERHOURS_REVIEWERS ?? "")
        .split(",")
        .map((v) => v.trim())
        .find((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)),
    };
  }
  if (
    !(
      await c.query(
        `SELECT 1 FROM afterhours.profiles p JOIN neon_auth."user" u ON u.id::text=p.auth_user_id WHERE p.id=$1 AND NOT coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND p.disabled_at IS NULL AND NOT p.review_hold AND u."emailVerified" AND (NOT coalesce(u.banned,false) OR u."banExpires"<now())`,
        [row.peer_id],
      )
    ).rows.length
  )
    return null;
  const p = (
    await c.query(
      `SELECT u.email,p.preferences,m.enabled FROM afterhours.profiles p JOIN neon_auth."user" u ON u.id::text=p.auth_user_id JOIN afterhours.mail_preferences m ON m.profile_id=p.id WHERE p.id=$1 AND NOT coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND p.disabled_at IS NULL AND NOT p.review_hold AND u."emailVerified" AND (NOT coalesce(u.banned,false) OR u."banExpires"<now())`,
      [row.recipient_id],
    )
  ).rows[0];
  if (!p?.enabled || !p.preferences.emailAlerts) return null;
  const r = (
    await c.query(
      `SELECT * FROM afterhours.regulars WHERE first_id=least($1::uuid,$2::uuid) AND second_id=greatest($1::uuid,$2::uuid) AND NOT EXISTS(SELECT 1 FROM afterhours.player_blocks WHERE(blocker_id=$1 AND blocked_id=$2) OR(blocker_id=$2 AND blocked_id=$1))`,
      [row.recipient_id, row.peer_id],
    )
  ).rows[0];
  if (!r) return null;
  if (row.kind === "daily" && (!r.daily_first || !r.daily_second)) return null;
  if (
    row.kind === "daily" &&
    new Date(row.due_at).getTime() < Date.now() - 86400000
  )
    return null;
  if (
    row.kind === "nudge" &&
    !(
      await c.query(
        "SELECT 1 FROM afterhours.play_requests WHERE id=$1 AND status='pending' AND expires_at>now()",
        [row.source_key.split(":")[1]],
      )
    ).rows.length
  )
    return null;
  if (row.kind === "reminder") {
    const s = (
      await c.query(
        "SELECT * FROM afterhours.scheduled_nights WHERE id=$1 AND status='accepted' AND starts_at>now()",
        [row.source_key.split(":")[1]],
      )
    ).rows[0];
    if (
      !s ||
      !(s.sender_id === row.recipient_id ? s.remind_sender : s.remind_recipient)
    )
      return null;
  }
  return p;
}
export async function flushMail(pool, { send = fetch } = {}) {
  if (
    !process.env.RESEND_API_KEY ||
    !process.env.NEON_AUTH_COOKIE_SECRET ||
    !pool
  )
    return { configured: false };
  const c = await pool.connect();
  const started = Date.now();
  let processed = 0;
  try {
    await c.query("BEGIN");
    const acquired = (
      await c.query(
        "SELECT pg_try_advisory_xact_lock(hashtext('afterhours-mail')) AS locked",
      )
    ).rows[0].locked;
    if (!acquired) {
      await c.query("ROLLBACK");
      return { configured: true, busy: true };
    }
    await queueReminders(c);
    // Consent changes cancel queued provider schedules, including when the app
    // is closed. The API calls this worker after changes; daily cleanup retries.
    const scheduled = (
      await c.query(
        "SELECT * FROM afterhours.mail_outbox WHERE provider_id IS NOT NULL AND due_at>now() AND status IN('sent','cancelled') LIMIT 80",
      )
    ).rows;
    for (const row of scheduled) {
      if (Date.now() - started > 8000) break;
      if (row.status === "cancelled" || !(await eligible(c, row))) {
        const response = await send(
          `https://api.resend.com/emails/${encodeURIComponent(row.provider_id)}/cancel`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
            signal: AbortSignal.timeout(3000),
          },
        );
        if (response.ok || response.status === 404)
          await c.query(
            "UPDATE afterhours.mail_outbox SET status='cancelled',provider_id=NULL WHERE id=$1",
            [row.id],
          );
      }
    }
    const rows = (
      await c.query(
        "SELECT * FROM afterhours.mail_outbox WHERE status='pending' AND attempts<5 AND due_at<=now()+interval '24 hours' ORDER BY due_at LIMIT 8 FOR UPDATE SKIP LOCKED",
      )
    ).rows;
    for (const row of rows) {
      if (Date.now() - started > 8000) break;
      const person = await eligible(c, row);
      if (!person?.email) {
        await c.query(
          "UPDATE afterhours.mail_outbox SET status='cancelled' WHERE id=$1",
          [row.id],
        );
        continue;
      }
      const total = (
        await c.query(
          "SELECT count(*)::int n FROM afterhours.mail_outbox WHERE status='sent' AND sent_at>now()-interval '1 day'",
        )
      ).rows[0].n;
      if (total >= 40) break;
      if (
        row.peer_id &&
        (
          await c.query(
            "SELECT 1 FROM afterhours.mail_outbox WHERE recipient_id=$1 AND peer_id=$2 AND status='sent' AND due_at::date=$3::timestamptz::date AND id<>$4",
            [row.recipient_id, row.peer_id, row.due_at, row.id],
          )
        ).rows.length
      ) {
        await c.query(
          "UPDATE afterhours.mail_outbox SET status='cancelled' WHERE id=$1",
          [row.id],
        );
        continue;
      }
      const unsub = row.recipient_id
        ? `https://afterhours.casa/?page=unsubscribe&token=${unsubscribeToken(row.recipient_id)}`
        : null;
      const subject =
        row.kind === "report"
          ? "A safety report needs review"
          : row.kind === "reminder"
            ? "Your game night is coming up"
            : row.kind === "daily"
              ? "Your shared card is ready"
              : "You have a nudge";
      const text = `${subject}. Open Afterhours and sign in to view it.\n\nhttps://afterhours.casa/\n${unsub ? `\nStop these alerts: ${unsub}` : ""}`;
      const payload = {
        from: "Afterhours <noreply@afterhours.casa>",
        to: [person.email],
        subject,
        text,
        ...(new Date(row.due_at).getTime() > Date.now() + 10000
          ? { scheduled_at: new Date(row.due_at).toISOString() }
          : {}),
        ...(unsub
          ? {
              headers: {
                "List-Unsubscribe": `<https://afterhours.casa/api/notifications/unsubscribe?token=${unsubscribeToken(row.recipient_id)}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            }
          : {}),
      };
      await c.query(
        "UPDATE afterhours.mail_outbox SET attempts=attempts+1 WHERE id=$1",
        [row.id],
      );
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": row.id,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) {
        const result = await response.json();
        await c.query(
          "UPDATE afterhours.mail_outbox SET status='sent',sent_at=now(),provider_id=$2 WHERE id=$1",
          [row.id, result.id],
        );
        processed++;
      }
    }
    await c.query("COMMIT");
    return { configured: true, processed };
  } catch {
    await c.query("ROLLBACK").catch(() => {});
    return { configured: true, retryNeeded: true };
  } finally {
    c.release();
  }
}
export function attachUnsubscribe(router, pool) {
  router.post("/api/notifications/unsubscribe", async (req, res) => {
    const token = req.body?.token ?? req.query.token;
    if (!pool || typeof token !== "string" || token.length > 100)
      return res.status(400).json({ error: "This link is unavailable." });
    try {
      await pool.query(
        "UPDATE afterhours.mail_preferences SET enabled=false WHERE unsubscribe_hash=$1",
        [hash(token)],
      );
      await pool.query(
        "UPDATE afterhours.profiles SET preferences=jsonb_set(preferences,'{emailAlerts}','false'::jsonb) WHERE id IN(SELECT profile_id FROM afterhours.mail_preferences WHERE unsubscribe_hash=$1)",
        [hash(token)],
      );
      await flushMail(pool);
      res.json({ unsubscribed: true });
    } catch {
      res.status(503).json({ error: "Please try again." });
    }
  });
}
