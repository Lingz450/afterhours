import { test, expect } from "@playwright/test";

test("invalid JSON and oversized requests return safe, readable API errors", async ({
  request,
}) => {
  for (const [data, status] of [
    ['{"action":', 400],
    [JSON.stringify({ text: "x".repeat(3 * 1024 * 1024) }), 413],
  ] as const) {
    const response = await request.post("/api/online/room", {
      headers: { "Content-Type": "application/json" },
      data,
    });
    expect(response.status()).toBe(status);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect(await response.json()).toEqual({
      ok: false,
      error: expect.any(String),
    });
    expect(await response.text()).not.toMatch(/stack|node_modules|SyntaxError/);
  }
});
