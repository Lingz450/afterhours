import { test, expect, type Page } from "@playwright/test";

const html = (page: Page) => page.locator("html");
// The page colour is painted on the root element (the body itself is clear).
const bodyBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
const toggle = (page: Page, label: string) =>
  page.getByRole("button", { name: label, exact: true }).first();

test("the site is dark until someone chooses light, and the toggle switches and remembers it", async ({ page }) => {
  await page.goto("/");
  await expect(toggle(page, "Switch to light mode")).toBeVisible({ timeout: 30000 });
  await expect(html(page)).not.toHaveAttribute("data-theme", "light");
  const dark = (await bodyBackground(page)).match(/\d+/g)!.map(Number);
  expect(Math.max(...dark.slice(0, 3))).toBeLessThan(60);

  await toggle(page, "Switch to light mode").click();
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  expect(await bodyBackground(page)).toBe("rgb(255, 255, 255)");
  expect(await page.evaluate(() => localStorage.getItem("afterhours-theme"))).toBe("light");
  // The browser's own chrome follows.
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#ffffff");
  // The button now offers the way back.
  await expect(toggle(page, "Switch to dark mode")).toBeVisible();

  await toggle(page, "Switch to dark mode").click();
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => localStorage.getItem("afterhours-theme"))).toBe("dark");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#242225");
});

test("a saved light choice is applied before the page paints, so there is no dark flash", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("afterhours-theme", "light"));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  // Read straight away, before the app has had a chance to run.
  expect(await html(page).getAttribute("data-theme")).toBe("light");
  expect(await bodyBackground(page)).toBe("rgb(255, 255, 255)");
  await page.reload({ waitUntil: "domcontentloaded" });
  expect(await html(page).getAttribute("data-theme")).toBe("light");
});

test("a saved dark choice stays dark, and a junk value is ignored", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => localStorage.setItem("afterhours-theme", "dark"));
  await page.reload({ waitUntil: "domcontentloaded" });
  expect(await html(page).getAttribute("data-theme")).toBe("dark");
  await page.evaluate(() => localStorage.setItem("afterhours-theme", "purple"));
  await page.reload({ waitUntil: "domcontentloaded" });
  expect(await html(page).getAttribute("data-theme")).toBeNull();
});

test("blocked storage does not break the toggle for the current visit", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await toggle(page, "Switch to light mode").click({ timeout: 30000 });
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  expect(errors).toEqual([]);
});

test("the toggle works from the keyboard and is reachable in the sign-in header", async ({ page }) => {
  await page.goto("/?deck=together");
  await page.getByRole("button", { name: "Play We Belong Together", exact: true }).click({ timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Welcome back.", exact: true })).toBeVisible({ timeout: 30000 });
  const button = toggle(page, "Switch to light mode");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(html(page)).toHaveAttribute("data-theme", "light");
  await expect(toggle(page, "Switch to dark mode")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(html(page)).toHaveAttribute("data-theme", "dark");
});

test("game cards keep their dark faces and neon in light mode", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("afterhours-theme", "light"));
  await page.goto("/");
  const printed = page.locator(".printed-card").first();
  await expect(printed).toBeVisible({ timeout: 30000 });
  // The printed cards keep their own face, rather than turning white.
  const face = await printed.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(face).not.toBe("rgb(255, 255, 255)");
  expect(face).not.toBe("rgb(247, 245, 241)");
});
