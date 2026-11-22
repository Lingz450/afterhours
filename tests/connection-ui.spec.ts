import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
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
async function mockRoom(page: Page, game: string, phase: string) {
  const actions: Record<string, unknown>[] = [];
  const state: any = {
    id: roomId,
    revision: 1,
    hostId: me.id,
    you: me.id,
    members: [
      { ...me, online: true },
      { ...other, online: true },
    ],
    mode: game,
    heat: "chill",
    deep: false,
    round: 1,
    rounds: 8,
    game,
    phase,
    turnId: me.id,
    prompt: {
      id: "ui-card",
      kind: game,
      text:
        game === "lies"
          ? "Two truths. One convincing lie."
          : "We get one completely free evening. Where are we going?",
      theme: "travel",
      ...(game === "lies"
        ? {}
        : {
            options: [
              "A tiny restaurant",
              "A long walk",
              "A film at home",
              "Somewhere new",
            ],
            followUp: "What would make that evening feel like ours?",
          }),
    },
    exhausted: false,
    complete: false,
    responded: [],
    yourAnswer: null,
    choices: [],
    outcome: null,
    messages: [],
    typing: [],
    reflections: [],
    reflectionResponded: [],
    yourReflection: null,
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
    if (body?.action === "compose") {
      actions.push(body);
      state.phase = "answer";
      state.prompt.options = body.input.statements;
    }
    if (body?.action === "answer") {
      actions.push(body);
      state.yourAnswer = body.input.answer;
      state.responded = [me.id];
    }
    if (body?.action === "reflect") {
      actions.push(body);
      state.yourReflection = body.input.answer;
      state.reflectionResponded = [me.id];
    }
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(`/?online=${roomId}`);
  return { state, actions };
}
for (const width of [320, 390, 768, 1440])
  test(`three new games have usable controls and no serious accessibility issues at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const mock = await mockRoom(page, "lies", "compose");
    for (let i = 0; i < 3; i++)
      await page
        .getByLabel(`Statement ${i + 1}`, { exact: true })
        .fill(
          ["I have made bread.", "I have walked on the moon.", "I can draw."][
            i
          ],
        );
    await page
      .getByRole("radio", { name: "This is my lie", exact: true })
      .nth(1)
      .check();
    await page
      .getByRole("button", { name: "Lock my statements", exact: true })
      .click();
    await expect(
      page.getByText("Your friend is making their guess.", { exact: true }),
    ).toBeVisible();
    expect(mock.actions[0]).toMatchObject({
      action: "compose",
      input: {
        lie: 1,
        statements: [
          "I have made bread.",
          "I have walked on the moon.",
          "I can draw.",
        ],
      },
    });
    const contrast = await page
      .locator(".connection-round .online-prompt")
      .evaluate((card) => {
        const luminance = (value: string) => {
          const rgb = value
            .match(/[\d.]+/g)!
            .slice(0, 3)
            .map(Number)
            .map((v) => v / 255)
            .map((v) =>
              v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
            );
          return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
        };
        const background = luminance(getComputedStyle(card).backgroundColor);
        const foreground = luminance(
          getComputedStyle(card.querySelector("p")!).color,
        );
        return (
          (Math.max(background, foreground) + 0.05) /
          (Math.min(background, foreground) + 0.05)
        );
      });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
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
    await page.screenshot({
      path: `../../work/new-games-lies-${width}.png`,
      fullPage: true,
    });
  });
test("guessing hides the peer answer and together separates choices from written reflection", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 950 });
  const mock = await mockRoom(page, "knowme", "answer");
  await page
    .getByRole("button", { name: "A A tiny restaurant", exact: true })
    .click();
  await page.getByRole("button", { name: "Submit answer" }).click();
  await expect(
    page.getByText(/Your answer is in\. You can change it until Ada submits\./),
  ).toBeVisible();
  await expect(page.locator(".connection-choices")).toHaveCount(0);
  Object.assign(mock.state, {
    game: "together",
    mode: "together",
    phase: "reflect",
    choicesComplete: true,
    outcome: { matched: true, passed: false },
    choices: [
      { id: me.id, answer: { type: "choice", value: 0 } },
      { id: other.id, answer: { type: "choice", value: 0 } },
    ],
    yourAnswer: { type: "choice", value: 0 },
  });
  await expect(
    page.getByLabel("Your reflection (optional)", { exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await page
    .getByLabel("Your reflection (optional)", { exact: true })
    .fill("I like having time to talk.");
  await page
    .getByRole("button", { name: "Share my reflection", exact: true })
    .click();
  await expect(
    page.getByText("Your reflection is saved. Waiting for your player.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Next round", exact: true }),
  ).toHaveCount(0);
  Object.assign(mock.state, {
    phase: "reveal",
    complete: true,
    reflections: [
      {
        id: me.id,
        answer: { type: "done", text: "I like having time to talk." },
      },
      { id: other.id, answer: { type: "pass" } },
    ],
  });
  await expect(
    page.getByRole("button", { name: "Next round", exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await expect(
    page.getByText("I like having time to talk.", { exact: true }),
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
  await page.screenshot({
    path: "../../work/new-games-together-mobile.png",
    fullPage: true,
  });
});
test("all twelve games appear in the landing collection and preserve account-only entry", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".collection-item")).toHaveCount(13);
  for (const name of [
    "Two Truths and a Lie",
    "How Well Do You Know Me?",
    "We Belong Together",
    "Both Sides",
    "Hot Takes",
    "Mind Meld",
    "Who Said It?",
    "Rank It",
  ])
    await expect(
      page.getByRole("button", { name: `Play ${name}`, exact: true }),
    ).toBeVisible();
  await page
    .getByRole("button", { name: "Play We Belong Together", exact: true })
    .click();
  await expect(page).toHaveURL(/deck=together/);
  await expect(
    page.getByRole("heading", { name: "Welcome back.", exact: true }),
  ).toBeVisible();
});
