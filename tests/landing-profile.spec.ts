import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { makePhoto, me, mockAccountApi, signedIn, signedOut, tinyPhoto } from "./helpers/mock-app";

const shots = process.env.AFTERHOURS_SHOTS;
const ghost = { ...me, name: "Ghost", avatar: 2, color: 2, photo: tinyPhoto };
const KEY = "afterhours:v1:account-profile";

test("signed in, the landing header shows the account photo and name, and opens the profile editor", async ({ page }) => {
  await page.goto("about:blank");
  const ghost = { ...me, name: "Ghost", avatar: 2, color: 2, photo: await makePhoto(page) };
  await signedIn(page, ghost);
  await mockAccountApi(page, ghost);
  await page.goto("/");
  const profile = page.getByRole("button", { name: "Your online profile: Ghost" });
  await expect(profile).toBeVisible();
  await expect(profile.locator("img.profile-photo")).toHaveCount(1);
  await expect(profile.locator(".header-profile-name")).toHaveText("Ghost");
  if (shots) {
    mkdirSync(shots, { recursive: true });
    await page.locator(".site-header").screenshot({ path: `${shots}/landing-header-signed-in.png` });
  }
  await profile.click();
  await expect(page.getByRole("heading", { name: "A face for your table." })).toBeVisible();
  await expect(page.getByLabel("What should we call you?")).toHaveValue("Ghost");
});

test("signed in with a face instead of a photo, the landing header shows that face in the account colour", async ({ page }) => {
  const face = { ...me, name: "Maya", avatar: 3, color: 4 };
  await signedIn(page, face);
  await mockAccountApi(page, face);
  await page.goto("/");
  const avatar = page.getByRole("button", { name: "Your online profile: Maya" }).locator("svg.profile-avatar rect");
  await expect(avatar).toHaveAttribute("fill", "#a8d9cc");
});

test("signed out, the landing header keeps the generic profile button and leads to sign-in", async ({ page }) => {
  await signedOut(page);
  await page.goto("/");
  const button = page.getByRole("button", { name: "Your profile", exact: true });
  await expect(button).toBeVisible();
  await expect(button.locator(".header-profile-name")).toHaveCount(0);
  await button.click();
  await expect(page.getByRole("heading", { name: "Welcome back." })).toBeVisible();
});

test("while the session loads there is a neutral placeholder, never the generic face", async ({ page }) => {
  await page.addInitScript(() => {
    (window as any).__sawGenericFace = false;
    new MutationObserver(() => {
      if (document.querySelector(".header-profile svg.profile-avatar")) (window as any).__sawGenericFace = true;
    }).observe(document, { childList: true, subtree: true });
  });
  // Each sign-in call takes 400ms, so the account is known after about 1s.
  await signedIn(page, ghost, 400);
  await mockAccountApi(page, ghost);
  await page.goto("/");
  const button = page.locator(".header-profile");
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(button.locator("svg.profile-avatar")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Your online profile: Ghost" })).toBeVisible({ timeout: 10000 });
  await expect(button.locator("img.profile-photo")).toHaveCount(1);
  expect(await page.evaluate(() => (window as any).__sawGenericFace)).toBe(false);
});

test("a device that has signed in before shows the right profile at once, even while the session loads", async ({ page }) => {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(ghost)]);
  await signedIn(page, ghost, 2500);
  await mockAccountApi(page, ghost);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Your online profile: Ghost" })).toBeVisible({ timeout: 1000 });
  await expect(page.locator(".header-profile svg.profile-avatar")).toHaveCount(0);
});

test("a remembered profile is dropped when the session turns out to be signed out", async ({ page }) => {
  await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, JSON.stringify(ghost)]);
  await signedOut(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Your profile", exact: true })).toBeVisible({ timeout: 10000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBeNull();
});

test("on a phone the signed-in avatar sits in the header without overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("about:blank");
  const ghost = { ...me, name: "Ghost", avatar: 2, color: 2, photo: await makePhoto(page) };
  await signedIn(page, ghost);
  await mockAccountApi(page, ghost);
  await page.goto("/");
  const button = page.getByRole("button", { name: "Your online profile: Ghost" });
  await expect(button).toBeVisible();
  await expect(button.locator(".header-profile-name")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  if (shots) await page.locator(".site-header").screenshot({ path: `${shots}/landing-header-signed-in-390.png` });
});
