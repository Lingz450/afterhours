import { test, expect } from "@playwright/test";

test.beforeEach(async ({ request }) => {
  const health = await request.get("/api/health");
  test.skip(
    health.status() !== 200,
    "Optional Neon connection is not configured in this checkout.",
  );
});

test("Neon catalog is seeded and anonymous profile access does not expose another identity", async ({
  request,
  playwright,
}) => {
  const count = await request.get("/api/cards/count");
  expect(await count.json()).toMatchObject({
    total: 3020,
    adult: 1900,
    deep: 1415,
    spicy: 200,
  });
  expect(await (await request.get("/api/profile")).json()).toMatchObject({
    profile: null,
  });
  const profile = {
    name: "QA Profile One",
    bio: "Development verification profile.",
    avatar: 3,
    color: 4,
  };
  const saved = await request.put("/api/profile", { data: profile });
  expect(saved.status()).toBe(200);
  expect(saved.headers()["set-cookie"]).toContain("HttpOnly");
  expect((await (await request.get("/api/profile")).json()).profile).toEqual(
    profile,
  );
  const isolated = await playwright.request.newContext({
    baseURL: process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173",
  });
  expect(
    (await (await isolated.get("/api/profile")).json()).profile,
  ).toBeNull();
  await isolated.dispose();
});

test("synced played-card history is scoped to its profile and rejects unknown cards", async ({
  request,
  playwright,
}) => {
  await request.put("/api/profile", {
    data: { name: "QA History One", bio: "", avatar: 0, color: 1 },
  });
  expect(
    (
      await request.post("/api/history", {
        data: { ids: ["chill-truth-0", "not-a-real-card"] },
      })
    ).status(),
  ).toBe(200);
  expect((await (await request.get("/api/history")).json()).ids).toEqual([
    "chill-truth-0",
  ]);
  const other = await playwright.request.newContext({
    baseURL: process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173",
  });
  expect((await other.get("/api/history")).status()).toBe(401);
  await other.put("/api/profile", {
    data: { name: "QA History Two", bio: "", avatar: 1, color: 2 },
  });
  expect((await (await other.get("/api/history")).json()).ids).toEqual([]);
  await other.dispose();
});

test("profile APIs validate fields and reject cross-origin writes", async ({
  request,
}) => {
  expect(
    (
      await request.put("/api/profile", {
        data: { name: "QA", bio: "", avatar: 20, color: 0 },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.put("/api/profile", {
        headers: { Origin: "https://unrelated.example" },
        data: { name: "QA", bio: "", avatar: 0, color: 0 },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post("/api/history", { data: { ids: ["chill-truth-0"] } })
    ).status(),
  ).toBe(401);
});
