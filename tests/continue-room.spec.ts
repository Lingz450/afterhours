import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { allGames } from "../server/connection-games.mjs";
import { nextGameRoom } from "../server/next-game.mjs";

const shots = process.env.AFTERHOURS_SHOTS;

test("carrying on resets the room for a fresh game and keeps the same two players", () => {
  const next = nextGameRoom({
    mode: "bothsides",
    heat: "afterdark",
    rounds: 24,
    deep: true,
    edition: 2,
  });
  expect(next).toEqual({
    mode: "bothsides",
    intensity: "afterdark",
    deep: true,
    max_rounds: 24,
    game_roster: allGames,
    status: "waiting",
    round_number: 0,
    turn_index: 0,
    current_game: null,
    current_card: null,
    used_cards: [],
    exhausted: false,
    round_secret: null,
  });
  // Nothing in the reset touches the members, chat, host or invitation.
  expect(Object.keys(next)).not.toEqual(
    expect.arrayContaining(["host_profile_id", "invite_hash", "id"]),
  );
  // Older clients keep the four classics in a mix.
  expect(
    nextGameRoom({ mode: "mix", heat: "chill", rounds: 8, deep: false })
      .game_roster,
  ).toEqual(["truth", "never", "likely", "rather"]);
  for (const bad of [
    null,
    { mode: "nope", heat: "bold", rounds: 8, deep: false },
    { mode: "mix", heat: "spicy", rounds: 8, deep: false },
    { mode: "mix", heat: "bold", rounds: 9, deep: false },
    { mode: "mix", heat: "bold", rounds: 8, deep: "yes" },
  ])
    expect(() => nextGameRoom(bad as never)).toThrow();
});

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

async function room(
  page: Page,
  opts: { host: boolean; phase?: string; members?: number; invite?: string },
) {
  const actions: Record<string, any>[] = [];
  const state: any = {
    id: roomId,
    revision: 1,
    hostId: opts.host ? me.id : other.id,
    you: me.id,
    members: [
      { ...me, online: true },
      { ...other, online: true },
    ].slice(0, opts.members ?? 2),
    mode: "bothsides",
    heat: "bold",
    deep: false,
    round: 16,
    rounds: 16,
    game: "bothsides",
    phase: opts.phase ?? "finished",
    turnId: me.id,
    prompt: null,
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
              id: "s",
              userId: "ui-only",
              token: "s",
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
    if (body?.action === "continue") {
      actions.push(body);
      const i = body.input;
      Object.assign(state, {
        mode: i.mode,
        game: i.mode,
        heat: i.heat,
        deep: i.deep,
        rounds: i.rounds,
        round: 0,
        phase: "waiting",
        prompt: null,
        revision: state.revision + 1,
      });
    }
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(
    `/?online=${roomId}${opts.invite ? `&invite=${opts.invite}` : ""}`,
  );
  return { state, actions };
}

test("the host can play again in the same room and both land in the lounge with no new link", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 950 });
  const mock = await room(page, { host: true, invite: "tok-123" });
  await expect(
    page.getByRole("heading", { name: "One for you two." }),
  ).toBeVisible();
  // No "start a new night" detour: nothing sends the host back to set up a link.
  await expect(
    page.getByRole("button", { name: /Start a new night/ }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Both Sides", { exact: true }).first(),
  ).toBeVisible();
  await expect(page.getByText("16 rounds · Bold")).toBeVisible();
  if (shots) {
    mkdirSync(shots, { recursive: true });
    await page.screenshot({
      path: `${shots}/continue-host-finished.png`,
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  expect(mock.actions[0]).toMatchObject({
    action: "continue",
    roomId,
    input: {
      mode: "bothsides",
      heat: "bold",
      rounds: 16,
      deep: false,
      edition: 2,
    },
  });
  // Back in the lounge. Both players are seated, so there is no invitation box.
  await expect(
    page.getByRole("button", { name: "Start together" }),
  ).toBeEnabled();
  await expect(page.getByLabel("Your private invitation")).toHaveCount(0);
  await expect(
    page.getByText("Both Sides", { exact: false }).first(),
  ).toBeVisible();
});

test("the host can switch the game, mood, depth and length before carrying on", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 950 });
  const mock = await room(page, { host: true });
  await page
    .getByRole("button", { name: "Choose something else", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Truth or Dare", exact: true })
    .click();
  await page.getByRole("button", { name: "After dark", exact: true }).click();
  await page.getByRole("button", { name: "24 rounds", exact: true }).click();
  await page.getByRole("switch", { name: "Go deeper" }).click();
  await expect(
    page.getByText("24 rounds · After dark · Go deeper"),
  ).toBeVisible();
  if (shots)
    await page.screenshot({
      path: `${shots}/continue-host-choosing.png`,
      fullPage: true,
    });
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
  await page
    .getByRole("button", { name: "Set up the next game", exact: true })
    .click();
  expect(mock.actions[0].input).toEqual({
    mode: "truth",
    heat: "afterdark",
    rounds: 24,
    deep: true,
    edition: 2,
  });
  // The lounge shows the new lineup so the other player can see it first.
  await expect(
    page.getByText(/Truth or Dare.*24 rounds.*After dark/),
  ).toBeVisible();
});

test("the other player is told what is happening and cannot change the game", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 950 });
  await room(page, { host: false });
  await expect(
    page.getByText(/Waiting for Ada to pick what’s next/),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Play again" })).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Choose something else" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Leave the room", exact: true }),
  ).toBeVisible();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
});

test("a room still waiting for its second player keeps showing the invitation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await room(page, {
    host: true,
    phase: "waiting",
    members: 1,
    invite: "tok-123",
  });
  await expect(page.getByLabel("Your private invitation")).toBeVisible();
});
