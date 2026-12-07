// The contact form cannot choose a recipient or sender. This key is separate
// from optional player alerts and from Neon Auth's SMTP configuration.
export const SUPPORT_EMAIL = "hello@trustcodesystem.tech";

export async function flushSupportMail(pool, { send = fetch } = {}) {
  const apiKey = process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
  if (!pool || !apiKey) return { configured: false };
  let c;
  let processed = 0;
  try {
    c = await pool.connect();
    await c.query("BEGIN");
    const lock = await c.query(
      "SELECT pg_try_advisory_xact_lock(hashtext('afterhours-support-mail')) AS locked",
    );
    if (!lock.rows[0]?.locked) {
      await c.query("ROLLBACK");
      return { configured: true, busy: true };
    }
    const total = await c.query(
      "SELECT count(*)::int n FROM afterhours.support_messages WHERE mail_sent_at>now()-interval '1 day'",
    );
    const limit = Math.max(0, Math.min(2, 40 - total.rows[0].n));
    if (limit) {
      const { rows } = await c.query(
        `SELECT id,email,message FROM afterhours.support_messages
        WHERE mail_sent_at IS NULL AND mail_attempts<5 AND resolved_at IS NULL AND expires_at>now()
        AND (mail_attempted_at IS NULL OR mail_attempted_at<now()-interval '5 minutes')
        ORDER BY created_at LIMIT $1 FOR UPDATE SKIP LOCKED`,
        [limit],
      );
      for (const row of rows) {
        await c.query(
          "UPDATE afterhours.support_messages SET mail_attempts=mail_attempts+1,mail_attempted_at=now() WHERE id=$1",
          [row.id],
        );
        let providerId;
        try {
          const response = await send("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${apiKey}`,
              "Content-Type": "application/json",
              "Idempotency-Key": `support/${row.id}`,
            },
            signal: AbortSignal.timeout(3000),
            body: JSON.stringify({
              from: "Afterhours Support <noreply@afterhours.casa>",
              to: [SUPPORT_EMAIL],
              reply_to: row.email,
              subject: "Afterhours support request",
              text: `An Afterhours visitor asked for help. Reply to this email to reach them.\n\n${row.message}\n\nReference: ${row.id}\nTreat message content and links as untrusted.`,
            }),
          });
          if (response.ok) {
            const result = await response.json();
            if (typeof result.id === "string" && result.id) {
              providerId = result.id;
            }
          }
        } catch {
          // Keep the saved message, count the attempt, and retry on a later
          // submission or daily cleanup. Never log contact text or credentials.
        }
        if (providerId) {
          await c.query(
            "UPDATE afterhours.support_messages SET mail_sent_at=now(),mail_provider_id=$2 WHERE id=$1",
            [row.id, providerId],
          );
          processed++;
        }
      }
    }
    await c.query("COMMIT");
    return { configured: true, processed };
  } catch {
    await c?.query("ROLLBACK").catch(() => {});
    return { configured: true, retryNeeded: true };
  } finally {
    c?.release();
  }
}
