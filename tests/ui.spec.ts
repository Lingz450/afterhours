import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("mobile lobby fits, filters decks, and has no serious accessibility violations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Stay a little longer." }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Just the two of us", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Play Most Likely To", exact: true }),
  ).toHaveCount(0);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
});

test("switch thumbs remain inside their tracks in both states; dialog opening is gentle", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Settings", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const duration = await dialog.evaluate((el) =>
    parseFloat(getComputedStyle(el).animationDuration),
  );
  expect(duration).toBeGreaterThanOrEqual(0.6);
  const toggles = dialog.getByRole("switch");
  for (let i = 0; i < (await toggles.count()); i++) {
    for (let pass = 0; pass < 2; pass++) {
      await toggles.nth(i).click();
      await expect
        .poll(() =>
          toggles.nth(i).evaluate((el) => {
            const t = el.querySelector("[data-slot=switch-thumb]")!,
              a = el.getBoundingClientRect(),
              b = t.getBoundingClientRect();
            return (
              b.left >= a.left &&
              b.right <= a.right &&
              b.top >= a.top &&
              b.bottom <= a.bottom
            );
          }),
        )
        .toBe(true);
    }
  }
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).not.toBeVisible();
});

test("reduced motion suppresses long modal animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Settings", exact: true }).click();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => parseFloat(getComputedStyle(el).animationDuration)),
  ).toBeLessThan(0.01);
});
