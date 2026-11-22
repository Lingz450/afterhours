import { test, expect } from "@playwright/test";

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [844, 390],
]) {
  test(`landing, account entry, and settings fit ${width}×${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const fits = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      );
    expect(await fits()).toBe(true);
    expect(
      await page.locator(".landing-finale").evaluate((section) => {
        const mark = section.querySelector(".finale-mark");
        if (!mark) return false;
        const outer = section.getBoundingClientRect(),
          inner = mark.getBoundingClientRect();
        return inner.top >= outer.top && inner.top < outer.bottom;
      }),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Invite someone", exact: true })
      .last()
      .click();
    await expect(
      page.getByRole("heading", { name: "Welcome back." }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add player", exact: true }),
    ).toHaveCount(0);
    expect(await fits()).toBe(true);
    await page
      .getByRole("button", { name: "Back to the games", exact: true })
      .click();
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await page.getByRole("menuitem", { name: "Settings", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.evaluate((el) =>
      Promise.all(
        el
          .getAnimations({ subtree: true })
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {})),
      ),
    );
    expect(
      await dialog.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return (
          r.left >= -1 &&
          r.top >= -1 &&
          r.right <= innerWidth + 1 &&
          r.bottom <= innerHeight + 1
        );
      }),
    ).toBe(true);
    expect(await fits()).toBe(true);
  });
}
