import { test, expect } from "@playwright/test";
import { flushSupportMail } from "../server/support-mail.mjs";

test.describe("support delivery", () => {
  test.describe.configure({ mode: "serial" });
  const originalKey = process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
  test.beforeEach(() => {
    process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY = "test-only";
  });
  test.afterEach(() => {
    if (originalKey === undefined)
      delete process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
    else process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY = originalKey;
  });
  function fixture({ total = 0, locked = true } = {}) {
    const queries: { sql: string; values: unknown[] }[] = [];
    const query = async (sql: string, values: unknown[] = []) => {
      queries.push({ sql, values });
      if (sql.includes("pg_try_advisory")) return { rows: [{ locked }] };
      if (sql.includes("SELECT count")) return { rows: [{ n: total }] };
      if (sql.includes("SELECT id,email,message"))
        return {
          rows: [
            {
              id: "support-id",
              email: "visitor@example.invalid",
              message:
                "Please help with my account. <script>untrusted</script>",
            },
          ],
        };
      return { rows: [] };
    };
    return {
      queries,
      pool: { connect: async () => ({ query, release() {} }) },
    };
  }
  test("routes only to TrustCode with visitor reply-to and a stable retry key", async () => {
    const { pool, queries } = fixture();
    const sent: any[] = [];
    const result = await flushSupportMail(pool, {
      send: async (url: string, options: any) => {
        sent.push({ url, ...options });
        return { ok: true, json: async () => ({ id: "provider-id" }) };
      },
    });
    expect(result.processed).toBe(1);
    const payload = JSON.parse(sent[0].body);
    expect(payload.to).toEqual(["hello@trustcodesystem.tech"]);
    expect(payload.reply_to).toBe("visitor@example.invalid");
    expect(payload.from).toBe("Afterhours Support <noreply@afterhours.casa>");
    expect(payload.html).toBeUndefined();
    expect(sent[0].headers["Idempotency-Key"]).toBe("support/support-id");
    expect(
      queries.find((q) => q.sql.includes("mail_provider_id=$2"))?.values,
    ).toEqual(["support-id", "provider-id"]);
    expect(
      queries.find((q) => q.sql.includes("SELECT id,email,message"))?.sql,
    ).toContain("expires_at>now()");
  });
  for (const failure of ["reject", "timeout", "invalid-response"]) {
    test(`keeps a failed ${failure} delivery queued and records its attempt`, async () => {
      const { pool, queries } = fixture();
      const result = await flushSupportMail(pool, {
        send: async () => {
          if (failure === "timeout") throw new Error("timeout");
          return { ok: failure !== "reject", json: async () => ({}) };
        },
      });
      expect(result.processed).toBe(0);
      expect(
        queries.some((q) => q.sql.includes("mail_attempts=mail_attempts+1")),
      ).toBe(true);
      expect(queries.some((q) => q.sql.includes("mail_sent_at=now()"))).toBe(
        false,
      );
      expect(queries.at(-1)?.sql).toBe("COMMIT");
    });
  }
  test("does not send when disabled, busy, or the daily cap is reached", async () => {
    const send = async () => {
      throw new Error("must not send");
    };
    expect(
      await flushSupportMail(fixture({ locked: false }).pool, { send }),
    ).toEqual({ configured: true, busy: true });
    expect(
      await flushSupportMail(fixture({ total: 40 }).pool, { send }),
    ).toEqual({ configured: true, processed: 0 });
    delete process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
    expect(await flushSupportMail(null, { send })).toEqual({
      configured: false,
    });
  });
});
