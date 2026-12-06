import { test, expect } from "@playwright/test";
import { attachCommunityApi } from "../server/community-api.mjs";
const ownerId = "00000000-0000-4000-8000-000000000001",
  feedbackId = "00000000-0000-4000-8000-000000000009";
function fixture(owner = true, ready = true) {
  const routes = new Map<string, any>(),
    writes: any[] = [];
  let status = "open";
  const c = {
    release: () => {},
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      if (sql.includes("FROM afterhours.profiles WHERE auth_user_id"))
        return { rows: [{ id: ownerId, adult_confirmed_at: new Date() }] };
      if (sql.includes("information_schema.tables"))
        return { rows: ready ? [{ exists: 1 }] : [] };
      if (sql.startsWith("SELECT id,companion_key,reason"))
        return {
          rows: [
            {
              id: feedbackId,
              companion_key: "mara",
              reason: "other",
              note: "This reply was uncomfortable.",
              evidence: [
                {
                  author: "reporter",
                  type: "text",
                  text: "Hello",
                  time: 1,
                  authorId: "PRIVATE-REPORTER-ID",
                },
                {
                  author: "reported player",
                  type: "text",
                  text: "Reply",
                  time: 2,
                  prompt: "PRIVATE-MODEL-PROMPT",
                },
              ],
              status,
              created_at: "2026-12-06",
              reporter_id: "PRIVATE-REPORTER-ID",
              usage: "PRIVATE-USAGE",
            },
          ],
        };
      if (sql.startsWith("UPDATE afterhours.companion_feedback")) {
        status = args[1];
        return { rows: [{ id: feedbackId }] };
      }
      return { rows: [] };
    },
  };
  attachCommunityApi(
    {
      get: (path: string, fn: any) => routes.set("GET " + path, fn),
      post: (path: string, fn: any) => routes.set("POST " + path, fn),
    },
    { connect: async () => c },
    {
      authenticate: async () => ({
        id: "owner-auth",
        email: owner ? "owner@example.invalid" : "member@example.invalid",
      }),
    },
  );
  return {
    writes,
    request: async (method: string, body: any = {}) => {
      const result: any = { status: 200 };
      const res = {
        status: (code: number) => {
          result.status = code;
          return res;
        },
        json: (value: any) => {
          result.body = value;
        },
      };
      const previous = process.env.AFTERHOURS_REVIEWERS,
        mail = process.env.RESEND_API_KEY;
      process.env.AFTERHOURS_REVIEWERS = "owner@example.invalid";
      delete process.env.RESEND_API_KEY;
      try {
        await routes.get(method + " /api/online/review")(
          { method, path: "/api/online/review", body },
          res,
        );
      } finally {
        if (previous === undefined) delete process.env.AFTERHOURS_REVIEWERS;
        else process.env.AFTERHOURS_REVIEWERS = previous;
        if (mail !== undefined) process.env.RESEND_API_KEY = mail;
      }
      return result;
    },
  };
}

test("nonreviewers cannot read or resolve AI feedback", async () => {
  for (const method of ["GET", "POST"]) {
    const f = fixture(false);
    const result = await f.request(method, {
      kind: "companion",
      id: feedbackId,
      action: "resolve",
    });
    expect(result.status).toBe(403);
    expect(f.writes).toEqual([]);
  }
});

test("AI feedback is separate, visibly AI, and excludes reporter IDs and internal fields", async () => {
  const f = fixture();
  const result = await f.request("GET");
  expect(result.status).toBe(200);
  expect(result.body.reports).toEqual([]);
  expect(result.body.companionFeedback).toHaveLength(1);
  expect(result.body.companionFeedback[0]).toMatchObject({
    id: feedbackId,
    isCompanion: true,
    companionKey: "mara",
    companionName: "Mara",
    reason: "other",
    status: "open",
  });
  expect(JSON.stringify(result.body)).not.toContain("PRIVATE-");
  expect(result.body.companionFeedback[0].evidence[1]).toMatchObject({
    authorIsCompanion: true,
    authorCompanionKey: "mara",
  });
});

test("resolving AI feedback never quarantines a persona or creates a human safety action", async () => {
  const f = fixture();
  const result = await f.request("POST", {
    kind: "companion",
    id: feedbackId,
    action: "resolve",
  });
  expect(result.body).toMatchObject({ ok: true, reviewed: true });
  expect(
    f.writes.find((w) =>
      w.sql.startsWith("UPDATE afterhours.companion_feedback"),
    ).args,
  ).toEqual([feedbackId, "resolved"]);
  expect(
    f.writes.some(
      (w) =>
        w.sql.includes("UPDATE afterhours.profiles") ||
        w.sql.includes("UPDATE afterhours.safety_reports") ||
        w.sql.includes("neon_auth"),
    ),
  ).toBe(false);
  const denied = fixture();
  expect(
    (
      await denied.request("POST", {
        kind: "companion",
        id: feedbackId,
        action: "restrict",
      })
    ).status,
  ).toBe(400);
  expect(denied.writes.some((w) => w.sql.startsWith("UPDATE"))).toBe(false);
});

test("human review still works before the optional companion migration", async () => {
  const result = await fixture(true, false).request("GET");
  expect(result.status).toBe(200);
  expect(result.body.reports).toEqual([]);
  expect(result.body.companionFeedback).toEqual([]);
});
