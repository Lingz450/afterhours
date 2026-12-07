import { test, expect } from "@playwright/test";
import { attachAccountLifecycle } from "../server/account-lifecycle.mjs";

test("contact validates reply addresses, keeps spam limits, and saves before mail delivery", async () => {
  const oldSecret = process.env.NEON_AUTH_COOKIE_SECRET;
  const oldKey = process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
  process.env.NEON_AUTH_COOKIE_SECRET = "contact-test-secret";
  delete process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
  const handlers = new Map<string, any>();
  let count = 0;
  const queries: { sql: string; values: unknown[] }[] = [];
  const c = {
    release() {},
    query: async (sql: string, values: unknown[] = []) => {
      queries.push({ sql, values });
      return { rows: sql.includes("SELECT count") ? [{ n: count }] : [] };
    },
  };
  attachAccountLifecycle(
    { post: (path: string, fn: any) => handlers.set(path, fn), get() {} },
    { connect: async () => c },
  );
  async function submit(body: unknown) {
    const result: any = { code: 200 };
    const response = {
      status: (code: number) => {
        result.code = code;
        return response;
      },
      json: (data: unknown) => {
        result.data = data;
      },
    };
    await handlers.get("/api/contact")(
      { body, headers: {}, ip: "test-ip" },
      response,
    );
    return result;
  }
  try {
    for (const email of [
      "bad",
      "person@example.invalid\r\nBcc: other@example.invalid",
      "first@example.invalid,second@example.invalid",
    ]) {
      expect((await submit({ email, message: "Help please" })).code).toBe(400);
    }
    expect(queries).toHaveLength(0);
    expect(
      (
        await submit({
          email: " visitor@example.invalid ",
          message: " Help please ",
          to: "attacker@example.invalid",
        })
      ).data.received,
    ).toBe(true);
    expect(
      queries
        .find((q) =>
          q.sql.startsWith("INSERT INTO afterhours.support_messages"),
        )
        ?.values.slice(0, 2),
    ).toEqual(["visitor@example.invalid", "Help please"]);
    expect(queries.at(-1)?.sql).toBe("COMMIT");
    count = 3;
    expect(
      (await submit({ email: "visitor@example.invalid", message: "Again" }))
        .code,
    ).toBe(429);
    expect(queries.at(-1)?.sql).toBe("ROLLBACK");
  } finally {
    if (oldSecret === undefined) delete process.env.NEON_AUTH_COOKIE_SECRET;
    else process.env.NEON_AUTH_COOKIE_SECRET = oldSecret;
    if (oldKey === undefined)
      delete process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY;
    else process.env.AFTERHOURS_SUPPORT_RESEND_API_KEY = oldKey;
  }
});
