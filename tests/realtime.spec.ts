import { test, expect } from "@playwright/test";

test("the retired anonymous Socket.IO transport is not served", async ({
  request,
}) => {
  const response = await request.get("/socket.io/?EIO=4&transport=polling");
  expect(await response.text()).not.toMatch(/^0\{"sid":/);
});
