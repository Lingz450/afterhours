import { test, expect } from "@playwright/test";

test("the old nickname room endpoint cannot create or join players", async ({
  request,
}) => {
  for (const action of ["host", "join", "poll", "audio"]) {
    const response = await request.post("/api/room", {
      data: {
        action,
        roomId: "00000000-0000-4000-8000-000000000001",
        input: { name: "Someone who is not registered" },
      },
    });
    expect(response.status()).toBe(410);
    expect(await response.json()).not.toHaveProperty("members");
  }
});
