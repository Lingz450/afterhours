import { test, expect } from "@playwright/test";

for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [844, 390]]) {
  test(`lobby, setup, game, and chat fit ${width}×${height}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: width < 768 });
    const page = await context.newPage();
    await page.goto(process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173");
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    expect(await fits()).toBe(true);
    expect(await page.locator('.landing-finale').evaluate((section) => {
      const mark = section.querySelector('.finale-mark');
      if (!mark) return false;
      const outer = section.getBoundingClientRect();
      const inner = mark.getBoundingClientRect();
      return getComputedStyle(section).position === 'relative' && inner.top >= outer.top && inner.top < outer.bottom;
    })).toBe(true);
    expect(await page.locator('.site-header button').evaluateAll((buttons) => buttons.every((button) => {
      const r = button.getBoundingClientRect();
      return r.width === 0 || (r.left >= 0 && r.right <= innerWidth);
    }))).toBe(true);
    await page.getByRole("button", { name: "Start the night", exact: true }).click();
    for (const name of ["QA Ada", "QA Tobi"]) {
      await page.getByRole("textbox", { name: "The guest list" }).fill(name);
      await page.getByRole("button", { name: "Add player", exact: true }).click();
    }
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Let’s make it a night" }).click();
    await expect(page.locator(".game-page")).toBeVisible();
    expect(await fits()).toBe(true);
    await page.getByRole("button", { name: "Open chat and voice notes", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "The side chat", exact: true });
    await expect(dialog).toBeVisible();
    await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))));
    expect(await dialog.evaluate((el) => { const r = el.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; })).toBe(true);
    const composer = page.getByRole("textbox", { name: "Message the room", exact: true });
    await composer.fill("A thought that stays here.\nAnd a second line.");
    expect(await composer.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })).toBe(true);
    if (process.env.AFTERHOURS_CAPTURE) await page.screenshot({ path: `../../work/qa/responsive-${width}-${height}.png` });
    await context.close();
  });
}
