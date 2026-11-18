import { test, expect } from "@playwright/test";

test("profile entry requires a registered account and cannot create a player from a nickname", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Your profile", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add player", exact: true }),
  ).toHaveCount(0);
  const response = await request.post("/api/online/account", {
    data: { name: "Invented player", adultConfirmed: true },
  });
  expect([401, 503]).toContain(response.status());
});
