import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { mockRoom, makePhoto } from "./helpers/mock-app";

const shots = process.env.AFTERHOURS_SHOTS;
for (const width of [320, 390, 1366, 2560]) {
  for (const game of ["never", "knowme"]) {
    test(`${game}: options, submit and sharing remain separated at ${width}px, including after scrolling`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width > 1000 ? 768 : 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await mockRoom(page, { game });
      const prompt = page.locator(".online-play .online-prompt").first();
      const options = page.locator(
        game === "never" ? ".online-choice-buttons" : ".connection-options",
      );
      const submit = page.getByRole("button", {
        name: "Submit answer",
        exact: true,
      });
      await expect(submit).toBeVisible();
      const a = (await options.boundingBox())!;
      const b = (await submit.boundingBox())!;
      expect(b.y - a.y - a.height).toBeGreaterThanOrEqual(16);
      const share = page.getByRole("region", {
        name: "Share this card",
        exact: true,
      });
      await share.scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        const el = document.querySelector(".share-card")!;
        window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 100);
      });
      const card = (await prompt.boundingBox())!;
      const panel = (await share.boundingBox())!;
      expect(panel.y - card.y - card.height).toBeGreaterThanOrEqual(16);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      ).toBe(false);
      if (shots) {
        mkdirSync(shots, { recursive: true });
        await page.screenshot({
          path: `${shots}/round-${game}-${width}.png`,
          fullPage: true,
        });
      }
    });
  }
}

for (const theme of ["dark", "light"]) {
  for (const width of [390, 1440]) {
    test(`Last call puts the people above a readable prompt in ${theme} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(
        (value) => localStorage.setItem("afterhours-theme", value),
        theme,
      );
      const photo = await makePhoto(page);
      await mockRoom(page, {
        game: "lastcall",
        profile: {
          id: "00000000-0000-4000-8000-000000000001",
          name: "Maya",
          bio: "",
          avatar: 0,
          color: 0,
          photo,
        },
        prompt: { text: "A moment from tonight you would revisit." },
        respond: (body, state) => {
          if (body.action === "lastcall-answer") {
            state.yourAnswer = { type: "pass" };
            state.revision += 1;
          }
        },
      });
      const heading = page.getByRole("heading", {
        name: "A moment worth revisiting.",
        exact: true,
      });
      await expect(heading).toBeVisible();
      await expect(page.locator(".last-call-people > span")).toHaveCount(2);
      const people = (await page.locator(".last-call-people").boundingBox())!;
      const title = (await heading.boundingBox())!;
      expect(people.y + people.height).toBeLessThan(title.y);
      expect(
        await heading.evaluate((el) =>
          parseFloat(getComputedStyle(el).fontSize),
        ),
      ).toBeLessThanOrEqual(38);
      await expect(
        page.getByRole("button", { name: "Pass Last call", exact: true }),
      ).toBeVisible();
      await expect(page.locator("audio[autoplay]")).toHaveCount(0);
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
      if (shots) {
        mkdirSync(shots, { recursive: true });
        await page.screenshot({
          path: `${shots}/last-call-${theme}-${width}.png`,
          fullPage: true,
        });
      }
      await page
        .getByRole("button", { name: "Pass Last call", exact: true })
        .click();
      await expect(
        page
          .getByRole("status")
          .filter({ hasText: "Your Last call is locked." }),
      ).toBeVisible();
    });
  }
}
