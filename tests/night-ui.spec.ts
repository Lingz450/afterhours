import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const me = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Maya",
  bio: "",
  avatar: 0,
  color: 0,
};
const peer = {
  ...me,
  id: "00000000-0000-4000-8000-000000000002",
  name: "Ada",
  avatar: 1,
  color: 2,
};
const roomId = "00000000-0000-4000-8000-000000000009";
async function app(
  page: Page,
  screen: "setup" | "reveal" | "lastcall" | "finished",
) {
  const actions: any[] = [];
  const state: any = {
    id: roomId,
    revision: 1,
    hostId: me.id,
    you: me.id,
    members: [
      { ...me, online: true },
      { ...peer, online: true },
    ],
    typing: [],
    messages: [],
    mode: "mix",
    heat: "chill",
    deep: false,
    round: screen === "lastcall" || screen === "finished" ? 8 : 1,
    rounds: 8,
    game: screen === "lastcall" ? "lastcall" : "rather",
    phase:
      screen === "finished"
        ? "finished"
        : screen === "lastcall"
          ? "answer"
          : "reveal",
    turnId: me.id,
    prompt: {
      id: "sample-live",
      kind: screen === "lastcall" ? "lastcall" : "rather",
      text:
        screen === "lastcall"
          ? "One small thing that made you smile tonight."
          : "Would you rather…",
      options:
        screen === "lastcall"
          ? undefined
          : [
              "An extraordinarily long scenic walk along the coast with plenty of time for conversation",
              "A quiet evening cooking a favourite meal together",
            ],
    },
    responded: [me.id, peer.id],
    yourAnswer: screen === "lastcall" ? null : { type: "choice", value: 0 },
    choices:
      screen === "lastcall"
        ? []
        : [
            { id: me.id, answer: { type: "choice", value: 0 } },
            { id: peer.id, answer: { type: "choice", value: 1 } },
          ],
    complete: screen !== "lastcall",
    exhausted: false,
    product: {
      version: 3,
      nightId: roomId,
      preset: "first-deal",
      ready: [],
      recap: {
        rounds: 7,
        games: [
          "rather",
          "never",
          "likely",
          "truth",
          "lies",
          "knowme",
          "together",
        ],
        matches: 1,
        together: 1,
        correct: 1,
        guesses: 2,
      },
      rematchYours: false,
      rematchRoomId: null,
      followUp: false,
      moodProposal: null,
      moodNotice: null,
      storyRequest: null,
    },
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
  await page.route("**/api/online/**", (route) => {
    const path = new URL(route.request().url()).pathname,
      body = route.request().postDataJSON();
    if (path.endsWith("/account"))
      return route.fulfill({ json: { profile: me, adultConfirmed: true } });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: {
          discoverable: false,
          busy: screen !== "setup",
          activeRoomId: null,
          requests: [],
          blocked: [],
        },
      });
    if (path.endsWith("/community"))
      return route.fulfill({
        json: {
          preferences: {
            ceiling: "bold",
            games: [],
            languages: [],
            photoVisibility: "everyone",
            emailAlerts: false,
          },
          discoveryChosen: true,
          reviewer: false,
          mailConfigured: false,
          regulars: [],
          scheduled: [],
          nights: [],
        },
      });
    actions.push(body);
    if (body?.action === "create") {
      state.phase = "waiting";
      state.round = 0;
    }
    if (body?.action === "follow-up") state.product.followUp = true;
    return route.fulfill({
      json: { ok: true, room: state, invite: "ui-invitation" },
    });
  });
  await page.goto(screen === "setup" ? "/?online" : `/?online=${roomId}`);
  return actions;
}
test("the landing offers two destinations, meaningful filters, thirteen tiles and an honestly labelled sample reveal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".collection-item")).toHaveCount(13);
  await page
    .getByRole("button", { name: "Guess each other", exact: true })
    .click();
  await expect(page.locator(".collection-item")).toHaveCount(3);
  await page.getByRole("button", { name: "Take turns", exact: true }).click();
  await expect(page.locator(".collection-item")).toHaveCount(1);
  await page.getByRole("button", { name: "All games", exact: true }).click();
  await page.locator(".sample-options input").first().check();
  await page
    .getByRole("button", { name: "Lock and reveal the example" })
    .click();
  await expect(
    page.getByText("Example answer · scripted for this demo"),
  ).toBeVisible();
  await expect(
    page.getByText("No account, live room, or other player is involved.", {
      exact: false,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Find a player", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/intent=find/);
});
test("First Deal is explicit and custom setup remains available", async ({
  page,
}) => {
  const actions = await app(page, "setup");
  await expect(
    page.getByRole("heading", { name: "First Deal", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Chill · 8 rounds · Go deeper off", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Make it your own", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Two Truths and a Lie 2–8 players" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Choose First Deal", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Create First Deal", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your room’s open.", exact: true }),
  ).toBeVisible();
  expect(actions.find((a) => a.action === "create").input).toMatchObject({
    preset: "first-deal",
    mode: "mix",
    heat: "chill",
    deep: false,
    rounds: 8,
    edition: 3,
  });
});
for (const width of [320, 390, 768, 1440])
  test(`new night interactions stay usable and accessible at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await app(page, "reveal");
    await expect(
      page.getByRole("button", { name: "Tell me more", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", {
        name: "Flip the card over · a follow-up",
        exact: true,
      })
      .click();
    await expect(
      page.getByText("What would make the other choice tempting?", {
        exact: true,
      }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Reply to this card", exact: true })
      .click();
    await expect(
      page.getByRole("textbox", { name: "Message the room" }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
    expect(errors).toEqual([]);
    const audit = await new AxeBuilder({ page }).analyze();
    expect(
      audit.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      ),
    ).toEqual([]);
    await page.screenshot({
      path: `../../work/night-reveal-${width}.png`,
      fullPage: true,
    });
  });
test("Last call distinguishes private text, voice and passing without starting the microphone", async ({
  page,
}) => {
  await app(page, "lastcall");
  await expect(
    page.getByRole("heading", {
      name: "One small thing that made you smile tonight.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Record instead · up to 30 seconds" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pass Last call", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Your thought · 0/140").fill("A new story.");
  await expect(
    page.getByRole("button", { name: "Lock my thought" }),
  ).toBeEnabled();
  expect(await page.locator("audio[autoplay]").count()).toBe(0);
});
test("the finish is short, keeps replay and does not ask another set of questions", async ({
  page,
}) => {
  const actions = await app(page, "finished");
  await expect(
    page.getByRole("heading", { name: "Play on.", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(
      ".night-recap, .night-pulse, .regular-question, .night-end-people",
    ),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Play again", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Done for tonight", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  expect(actions.some((a: { action: string }) => a.action === "continue")).toBe(
    true,
  );
});
