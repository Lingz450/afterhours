import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function start(
  page: Page,
  game = "Truth or Dare",
  names = ["Ada", "Tobi"],
) {
  await page.goto("/");
  await page.getByRole("button", { name: `Play ${game}`, exact: true }).click();
  for (const name of names) {
    await page.getByRole("textbox", { name: "The guest list" }).fill(name);
    await page.getByRole("button", { name: "Add player", exact: true }).click();
  }
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Let’s make it a night" }).click();
  await expect(page.locator(".game-page")).toBeVisible();
}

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

test("18+ checkbox never scrolls the outer modal and the X scrolls away with the header", async ({
  page,
}) => {
  await page.setViewportSize({ width: 850, height: 656 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Start the night", exact: true })
    .click();
  await page.getByRole("dialog").evaluate((el) =>
    Promise.all(
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  const scroll = page.locator(".modal-scroll");
  await scroll.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const before = await scroll.evaluate((el) => el.scrollTop);
  await page.getByRole("checkbox").check();
  await page.getByRole("checkbox").uncheck();
  expect(
    await page
      .locator("[data-slot=dialog-content]")
      .evaluate((el) => el.scrollTop),
  ).toBe(0);
  expect(
    Math.abs((await scroll.evaluate((el) => el.scrollTop)) - before),
  ).toBeLessThan(2);
  const close = page.getByRole("button", { name: "Close", exact: true });
  expect(
    await close.evaluate((el) => {
      const r = el.getBoundingClientRect(),
        parent = el.closest(".modal-scroll")!.getBoundingClientRect();
      return r.bottom < parent.top;
    }),
  ).toBe(true);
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

test("truth, skip, favourites, resume, and no-repeat history survive refresh", async ({
  page,
}) => {
  await start(page);
  await page.getByRole("button", { name: "Truth", exact: true }).click();
  const text = await page.locator(".playing-prompt h2").innerText();
  await page
    .getByRole("button", { name: "Save this card", exact: true })
    .click();
  await page.getByRole("button", { name: "Story told", exact: true }).click();
  await page
    .getByRole("button", { name: "Pass this card", exact: true })
    .click();
  const before = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("afterhours:v1:session")!),
  );
  expect(before.round).toBe(2);
  await page.reload();
  await page
    .getByRole("button", { name: "Pick up where you left off" })
    .click();
  await expect(page.locator(".round-progress")).toContainText("ROUND 3");
  await page.getByRole("button", { name: "Truth", exact: true }).click();
  expect(await page.locator(".playing-prompt h2").innerText()).not.toBe(text);
  const history = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("afterhours:v1:seen")!),
  );
  expect(history.length).toBeGreaterThanOrEqual(2);
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
});

test("private voting hides earlier picks and reveals the correct aggregate", async ({
  page,
}) => {
  await start(page, "Never Have I Ever");
  await page
    .getByRole("button", { name: "Reveal Never Have I Ever card", exact: true })
    .click();
  await page.getByRole("button", { name: "Let’s vote", exact: true }).click();
  await page.getByRole("button", { name: "I’m Ada", exact: true }).click();
  await page.getByRole("button", { name: "A I have", exact: false }).click();
  await expect(
    page.getByRole("heading", { name: "Pass it to Tobi." }),
  ).toBeVisible();
  await expect(page.locator(".result-bars")).toHaveCount(0);
  await page.getByRole("button", { name: "I’m Tobi", exact: true }).click();
  await page.getByRole("button", { name: "B Never", exact: false }).click();
  await expect(
    page.getByRole("heading", { name: "Well, that’s a split." }),
  ).toBeVisible();
  await expect(page.locator(".result-row")).toHaveCount(2);
  const stored = await page.evaluate(() =>
    localStorage.getItem("afterhours:v1:session"),
  );
  expect(stored).not.toContain("votes");
});

test("two browser contexts exchange messages and a recorded voice note in one room", async ({
  page,
  browser,
}) => {
  await start(page);
  await page.getByRole("button", { name: "Truth", exact: true }).click();
  await page
    .getByRole("button", { name: "Open chat and voice notes", exact: true })
    .click();
  await expect(page.locator(".chat-panel-header")).toContainText(
    "1 person in the room",
  );
  const id = await page.evaluate(
    () => JSON.parse(localStorage.getItem("afterhours:v1:session")!).id,
  );
  const guestContext = await browser.newContext({
    viewport: { width: 1360, height: 1000 },
  });
  const guest = await guestContext.newPage();
  await guest.goto(`${process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173"}/?room=${id}`);
  await guest
    .getByRole("textbox", { name: "Your chat name", exact: true })
    .fill("Sam");
  await guest
    .getByRole("button", { name: "Pull up a chair", exact: true })
    .click();
  await expect(page.locator(".chat-panel-header")).toContainText(
    "2 people in the room",
  );
  await page
    .getByRole("textbox", { name: "Message the room", exact: true })
    .fill("That answer needs a follow-up.");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(guest.locator(".message-bubble")).toContainText(
    "That answer needs a follow-up.",
  );
  await guest
    .getByRole("textbox", { name: "Message the room", exact: true })
    .fill("Go on, I’m listening.");
  await guest
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(page.locator(".message-bubble").last()).toContainText(
    "Go on, I’m listening.",
  );
  await page
    .getByRole("button", { name: "Record a voice note", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Cancel recording", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Cancel recording", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Record a voice note", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Record a voice note", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Stop recording", exact: true }),
  ).toBeVisible();
  await page.waitForTimeout(1100);
  await page
    .getByRole("button", { name: "Stop recording", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Play voice note preview", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Send voice note", exact: true })
    .click();
  await expect(
    guest.getByRole("button", {
      name: "Play voice note from Ada",
      exact: true,
    }),
  ).toBeVisible();
  await guest
    .getByRole("button", { name: "Play voice note from Ada", exact: true })
    .click();
  await expect(
    guest.getByRole("button", {
      name: "Pause voice note from Ada",
      exact: true,
    }),
  ).toBeVisible();
  await guestContext.close();
});

test("empty chat stays still, artwork cannot overlap, and drafts grow without native controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await start(page);
  await page
    .getByRole("button", { name: "Open chat and voice notes", exact: true })
    .click();
  const thread = page.locator(".chat-thread");
  await expect(thread).toHaveClass(/is-empty/);
  expect(await thread.evaluate((el) => getComputedStyle(el).overflowY)).toBe(
    "hidden",
  );
  expect(
    await page.locator(".chat-empty").evaluate((el) => {
      const art = el.querySelector(".chat-empty-doodle")!,
        h = el.querySelector("h3")!;
      return (
        getComputedStyle(art).display === "none" ||
        art.getBoundingClientRect().bottom <= h.getBoundingClientRect().top
      );
    }),
  ).toBe(true);
  const box = page.getByRole("textbox", {
    name: "Message the room",
    exact: true,
  });
  const initial = await box.evaluate((el) => el.clientHeight);
  const draft =
    "One thought.\nAnd another.\nA third line.\nA fourth line.\nStill typing.";
  await box.fill(draft);
  expect(await box.evaluate((el) => el.clientHeight)).toBeGreaterThan(
    initial + 40,
  );
  expect(await box.evaluate((el) => getComputedStyle(el).resize)).toBe("none");
  expect(await box.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe(
    "none",
  );
  await page.getByRole("button", { name: "Close chat", exact: true }).click();
  await page
    .getByRole("button", { name: "Open chat and voice notes", exact: true })
    .click();
  await expect(box).toHaveValue(draft);
  await expect(page.locator(".chat-panel-header")).toContainText(
    "1 person in the room",
  );
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(thread).toHaveClass(/has-messages/);
  expect(await thread.evaluate((el) => getComputedStyle(el).overflowY)).toBe(
    "auto",
  );
  await expect(box).toHaveValue("");
});

test("chat opens as a contained mobile sheet with accessible controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);
  await page
    .getByRole("button", { name: "Open chat and voice notes", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "The side chat",
    exact: true,
  });
  await expect(dialog).toBeVisible();
  await dialog.evaluate((el) =>
    Promise.all(
      el.getAnimations({ subtree: true })
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  expect(
    await dialog.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.left >= 0 &&
        r.right <= innerWidth &&
        r.top >= 0 &&
        r.bottom <= innerHeight
      );
    }),
  ).toBe(true);
  await dialog.evaluate((el) =>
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
