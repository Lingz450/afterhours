import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";

const shots = process.env.AFTERHOURS_SHOTS;
const me = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Maya",
  bio: "",
  avatar: 0,
  color: 0,
};
const other = {
  ...me,
  id: "00000000-0000-4000-8000-000000000002",
  name: "Ada",
  avatar: 2,
  color: 1,
};
const roomId = "00000000-0000-4000-8000-000000000009";

async function mockRoom(page: Page) {
  const actions: Record<string, any>[] = [];
  const state: any = {
    id: roomId,
    revision: 1,
    hostId: me.id,
    you: me.id,
    members: [
      { ...me, online: true },
      { ...other, online: true },
    ],
    mode: "bothsides",
    heat: "chill",
    deep: false,
    round: 1,
    rounds: 8,
    game: "bothsides",
    phase: "answer",
    turnId: me.id,
    prompt: {
      id: "ui-card",
      kind: "bothsides",
      text: "What’s {whose} texting style, really?",
      options: [
        "Replies in seconds, every time",
        "Vanishes for hours, then writes an essay",
        "Sends voice notes instead of typing",
        "Answers with memes and nothing else",
      ],
      followUp: "What’s the funniest text mix-up you’ve had?",
    },
    exhausted: false,
    complete: false,
    responded: [],
    yourAnswer: null,
    choices: [],
    outcome: null,
    messages: [],
    typing: [],
  };
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      json: new URL(route.request().url()).pathname.endsWith("/token")
        ? { token: "ui.only.fake-token" }
        : {
            user: {
              id: "ui-only",
              name: me.name,
              email: "maya@example.invalid",
              emailVerified: true,
            },
            session: {
              id: "ui-session",
              userId: "ui-only",
              token: "ui-session",
              expiresAt: new Date(Date.now() + 86400000).toISOString(),
            },
          },
    }),
  );
  await page.route("**/api/online/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON();
    if (path.endsWith("/account"))
      return route.fulfill({
        json: { ok: true, profile: me, adultConfirmed: true },
      });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: {
          ok: true,
          discoverable: false,
          busy: true,
          activeRoomId: roomId,
          requests: [],
          blocked: [],
        },
      });
    if (body?.action === "answer") {
      actions.push({
        ...body,
        games: route.request().headers()["x-afterhours-games"],
      });
      state.yourAnswer = body.input.answer;
      state.responded = [me.id];
    }
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(`/?online=${roomId}`);
  return { state, actions };
}

for (const width of [320, 390, 768, 1440])
  test(`both sides: answer twice, lock in, then see both views at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const mock = await mockRoom(page);

    // Step 1 is about you. The stem reads naturally with "you".
    await expect(
      page.getByRole("heading", {
        name: "What’s your texting style, really?",
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: /^A Replies in seconds/ })
      .click();

    // Step 2 is about your partner, by name.
    await expect(
      page.getByRole("heading", {
        name: "What’s Ada’s texting style, really?",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Submit answers", exact: true }),
    ).toBeDisabled();
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({
        path: `${shots}/both-sides-answer-${width}.png`,
        fullPage: true,
      });
    }
    await page
      .getByRole("button", { name: /^C Sends voice notes/ })
      .click();
    await page
      .getByRole("button", { name: "Submit answers", exact: true })
      .click();
    await expect(
      page.getByText(/Your answers are in\. You can change them until Ada submits\./),
    ).toBeVisible();
    expect(mock.actions[0]).toMatchObject({
      action: "answer",
      games: "bothsides,party",
      input: { round: 1, answer: { type: "choice", value: "0:2" } },
    });
    // The partner's pick is not on screen before the reveal.
    await expect(page.locator(".bs-panel")).toHaveCount(0);

    // Reveal: Maya matched (A and A), Ada did not (self B, seen as D).
    Object.assign(mock.state, {
      phase: "reveal",
      complete: true,
      choicesComplete: true,
      outcome: {
        passed: false,
        matches: 1,
        views: [
          { id: me.id, self: 0, seen: 0, same: true },
          { id: other.id, self: 1, seen: 2, same: false },
        ],
      },
      choices: [
        { id: me.id, answer: { type: "choice", value: "0:2" } },
        { id: other.id, answer: { type: "choice", value: "0:1" } },
      ],
    });
    await expect(page.getByText("One view matches.")).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator(".bs-panel")).toHaveCount(2);
    await expect(page.getByText("Same view", { exact: true })).toBeVisible();
    await expect(
      page.getByText("Different views", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Ada sees you as")).toBeVisible();
    await expect(page.getByText("You see Ada as")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Next round", exact: true }),
    ).toBeVisible();

    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      audit.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      ),
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({
        path: `${shots}/both-sides-reveal-${width}.png`,
        fullPage: true,
      });
    }
  });

test("both sides: a pass shows a waiting state and the answer cannot be changed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 950 });
  const mock = await mockRoom(page);
  await page.getByRole("button", { name: "Pass this card", exact: true }).click();
  await expect(page.getByText(/You passed this card\./)).toBeVisible();
  expect(mock.actions[0]).toMatchObject({
    input: { answer: { type: "pass" } },
  });
  await expect(page.locator(".connection-option")).toHaveCount(0);
});

test("both sides appears on the landing shelf as the eighth game", async ({
  page,
}) => {
  await page.goto("/");
  const tile = page.locator(".collection-bothsides");
  await expect(tile).toHaveCount(1);
  await tile.scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: "Play Both Sides", exact: true }),
  ).toBeVisible();
  if (shots) {
    mkdirSync(shots, { recursive: true });
    await page.locator(".collection-item").last().screenshot({
      path: `${shots}/both-sides-tile.png`,
    });
    await page.screenshot({ path: `${shots}/landing-shelf.png` });
  }
});
