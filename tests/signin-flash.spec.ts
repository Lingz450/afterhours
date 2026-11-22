import { test, expect } from "@playwright/test";
import { me, mockAccountApi, signedIn, signedOut } from "./helpers/mock-app";

// Someone who is already signed in must never see the sign-in page while the
// app checks their session. They see the plain loading page, then their room.
test("a signed-in player never sees the sign-in page while the session is checked", async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__sawSignIn = false;
    new MutationObserver(() => {
      if (document.querySelector(".auth-story, .account-panel")) (window as any).__sawSignIn = true;
    }).observe(document, { childList: true, subtree: true });
  });
  await signedIn(page, me, 500);
  await mockAccountApi(page, me);
  await page.route("**/api/online/discovery", (route) =>
    route.fulfill({ json: { ok: true, discoverable: false, busy: false, activeRoomId: null, discoveryChosen: true, requests: [], blocked: [] } }),
  );
  await page.goto("/?online&deck=mix&intent=invite");
  await expect(page.getByRole("status")).toContainText("Opening your table", { timeout: 5000 });
  await expect(page.getByRole("heading", { name: "What are we playing?" })).toBeVisible({ timeout: 30000 });
  expect(await page.evaluate(() => (window as any).__sawSignIn)).toBe(false);
});

test("a signed-out visitor sees the loading page, then the sign-in page", async ({ page }) => {
  await signedOut(page);
  await page.goto("/?online&deck=mix&intent=invite");
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Miles apart.")).toBeVisible();
});
