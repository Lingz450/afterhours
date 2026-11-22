import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const { width, reducedMotion } of [
  { width: 320, reducedMotion: "reduce" as const },
  { width: 1440, reducedMotion: "no-preference" as const },
]) {
  test(`play loading is styled before its deferred bundle arrives at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    let release!: () => void;
    const deferred = new Promise<void>((resolve) => (release = resolve));
    await page.route(
      /\/(?:src\/components\/OnlineExperience\.tsx|assets\/OnlineExperience-[^/]+\.js)(?:\?.*)?$/,
      async (route) => {
        await deferred;
        await route.continue();
      },
    );
    try {
      await page.goto("/");
      const play = async () => {
        if (width < 1100) {
          await page
            .getByRole("button", { name: "Open menu", exact: true })
            .click();
          await page
            .getByRole("menuitem", { name: "Invite someone", exact: true })
            .click();
        } else {
          await page
            .getByRole("banner")
            .getByRole("button", { name: "Invite someone", exact: true })
            .click();
        }
      };
      await play();
      await expect(page.getByRole("status")).toContainText(
        "Opening your table…",
      );
      await expect(page.locator(".table-loading-page")).toHaveCSS(
        "background-color",
        "rgb(24, 22, 22)",
      );
      await expect(page.locator(".table-loader__cards")).toHaveCSS(
        "position",
        "relative",
      );
      await expect(page.locator(".table-loader__card--front")).toHaveCSS(
        "animation-name",
        reducedMotion === "reduce" ? "none" : "table-card-breathe",
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      ).toBe(false);
      const audit = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(
        audit.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact ?? ""),
        ),
      ).toEqual([]);
      await page
        .getByRole("button", { name: "Back to the games", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "Stay a little longer." }),
      ).toBeVisible();
      await play();
      await expect(page.getByRole("status")).toContainText(
        "Opening your table…",
      );
      release();
      await expect(
        page.getByRole("heading", { name: "Welcome back." }),
      ).toBeVisible();
    } finally {
      release();
    }
  });
}
