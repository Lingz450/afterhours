import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("profile name, face, colour, and bio save and survive refresh", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Your profile", exact: true }).click();
  await page
    .getByRole("textbox", { name: /What should we call you/ })
    .fill("QA Night Owl");
  await page.getByRole("button", { name: "Avatar 3", exact: true }).click();
  await page.getByRole("button", { name: "Rose", exact: true }).click();
  await page
    .getByRole("textbox", { name: /A little about you/ })
    .fill("One more round is always my idea.");
  const response = page.waitForResponse(
    (r) => r.url().endsWith("/api/profile") && r.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "That’s me", exact: true }).click();
  expect([200, 503]).toContain((await response).status());
  await page.reload();
  await page.getByRole("button", { name: "Your profile", exact: true }).click();
  await expect(
    page.getByRole("textbox", { name: /What should we call you/ }),
  ).toHaveValue("QA Night Owl");
  await expect(
    page.getByRole("button", { name: "Avatar 3", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Rose", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("textbox", { name: /A little about you/ }),
  ).toHaveValue("One more round is always my idea.");
  await page.getByRole("dialog").evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
});
