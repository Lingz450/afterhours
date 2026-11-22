import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { me, mockRoom, person, roomId, signedOut } from "./helpers/mock-app";

// Rooms of three, four and eight: the lounge, each game's answer screen and
// reveal, newcomers watching, and the end of the night. UI only, with mocked
// rooms; the rules behind them are tested in group-rules.spec.ts.
const shots = process.env.AFTERHOURS_SHOTS;
const widths = [1440, 390, 320];
const names = (n: number) => Array.from({ length: n }, (_, i) => person(i).name);

async function overflowing(page: Page) {
  return page.evaluate(() => {
    const wide = document.documentElement.clientWidth;
    const out: string[] = [];
    if (document.documentElement.scrollWidth > wide)
      for (const el of document.querySelectorAll<HTMLElement>("body *")) {
        const box = el.getBoundingClientRect();
        if (box.width && box.right > wide + 1 && getComputedStyle(el).position !== "fixed")
          out.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} right=${Math.round(box.right)}`);
      }
    return out.slice(0, 6);
  });
}
async function look(page: Page, name: string, theme: string, width: number) {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: `${shots}/group-${theme}-${name}-${width}.png`, fullPage: true });
}
async function setup(page: Page, theme: string, width: number) {
  await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((t) => localStorage.setItem("afterhours-theme", t), theme);
}
const choice = (id: string, value: unknown) => ({ id, answer: { type: "choice", value } });
const ids = (n: number) => Array.from({ length: n }, (_, i) => person(i).id);

type Scenario = { game: string; extra: (n: number) => Record<string, unknown> };
const answerScenario: Scenario[] = ["truth", "never", "likely", "rather", "lies", "knowme", "together"].map((game) => ({
  game,
  extra: (n) => ({
    players: ids(n),
    // Round 3 of 16; the second person's turn.
    turnId: person(1).id,
    ...(game === "lies"
      ? { phase: "answer", round_secret: undefined }
      : {}),
  }),
}));
const revealScenario = (n: number): Record<string, Record<string, unknown>> => {
  const all = ids(n);
  const others = all.slice(1);
  return {
    truth: { phase: "reveal", complete: true, responded: [all[1]], choices: [{ id: all[1], answer: { type: "done", text: "I once flew a kite in a storm." } }] },
    never: { phase: "reveal", complete: true, responded: all, choices: all.map((id, i) => choice(id, i % 2 ? "have" : "never")) },
    likely: { phase: "reveal", complete: true, responded: all, choices: all.map((id, i) => choice(id, all[(i + 1) % n])) },
    rather: { phase: "reveal", complete: true, responded: all, choices: all.map((id, i) => choice(id, i % 2)) },
    lies: {
      phase: "reveal", complete: true, choicesComplete: true, responded: others, turnId: all[1],
      choices: others.map((id, i) => choice(id, i % 2 ? 2 : 1)),
      outcome: { passed: false, correctIndex: 1, guessers: others.map((id, i) => ({ id, right: i % 2 === 0 })), rightCount: Math.ceil(others.length / 2), guessedRight: false },
    },
    knowme: {
      phase: "reveal", complete: true, choicesComplete: true, responded: all, turnId: all[1],
      choices: all.map((id, i) => choice(id, i === 2 ? 0 : 2)),
      outcome: { passed: false, guessers: [all[0], ...all.slice(2)].map((id, i) => ({ id, right: i !== 1 })), rightCount: n - 2, guessedRight: false },
    },
    together: {
      phase: "reveal", complete: true, choicesComplete: true, responded: all,
      choices: all.map((id, i) => choice(id, i % 2 ? 3 : 1)),
      outcome: {
        passed: false, matched: true, everyone: false,
        groups: [
          { value: 1, ids: all.filter((_, i) => i % 2 === 0) },
          { value: 3, ids: all.filter((_, i) => i % 2 === 1) },
        ],
      },
    },
  };
};

for (const count of [3, 4])
  for (const s of answerScenario)
    test(`${s.game}: a room of ${count} shows every player and takes answers from all of them`, async ({ page }) => {
      await setup(page, "dark", 1440);
      await mockRoom(page, { game: s.game, members: count, extra: s.extra(count) });
      await expect(page.locator(".online-prompt").first()).toBeVisible({ timeout: 30000 });
      const roster = page.getByLabel("Players in this room").locator("> span");
      await expect(roster).toHaveCount(count);
      for (const name of names(count)) await expect(page.getByLabel("Players in this room")).toContainText(name);
      if (s.game === "likely")
        await expect(page.locator(".online-choice-buttons button")).toHaveCount(count);
      if (["never", "rather", "likely"].includes(s.game)) {
        await page.locator(".online-choice-buttons button").first().click();
        await expect(page.getByRole("button", { name: /Submit answer/ })).toBeEnabled();
        await expect(page.getByText("Choices stay private until everyone submits.")).toBeVisible();
      }
      if (s.game === "knowme") await expect(page.getByText(`Guess the answer ${person(1).name} would choose.`)).toBeVisible();
      if (s.game === "together") await expect(page.getByText("Answers stay private until everyone submits.")).toBeVisible();
    });

for (const count of [3, 4])
  for (const game of ["truth", "never", "likely", "rather", "lies", "knowme", "together"])
    test(`${game}: the reveal for ${count} players lists everyone and says who got it`, async ({ page }) => {
      await setup(page, "dark", 1440);
      const extra = revealScenario(count)[game];
      await mockRoom(page, { game, members: count, extra: { players: ids(count), turnId: person(1).id, ...extra } });
      await expect(page.getByText(/choices are in|The reveal|A little more understanding|Last call/).first()).toBeVisible({ timeout: 30000 });
      const body = page.locator("main");
      if (game === "never" || game === "rather" || game === "likely")
        await expect(page.locator(".online-reveal li")).toHaveCount(count);
      if (game === "lies") {
        await expect(page.locator(".connection-choices li")).toHaveCount(count - 1);
        await expect(body).toContainText(/spotted the lie/);
        await expect(body).toContainText(/got it|missed/);
      }
      if (game === "knowme") {
        await expect(page.locator(".connection-choices li")).toHaveCount(count);
        await expect(body).toContainText(`${count - 2} of ${count - 1} read it right.`);
      }
      if (game === "together") {
        await expect(page.locator(".connection-groups li")).toHaveCount(2);
        await expect(body).toContainText("Some of you are on the same wavelength.");
        await expect(page.locator(".connection-groups")).toContainText(person(0).name);
      }
    });

for (const theme of ["dark", "light"])
  for (const width of widths)
    for (const game of ["truth", "never", "likely", "rather", "lies", "knowme", "together"])
      for (const phase of ["answer", "reveal"])
        test(`${theme}: ${game} ${phase} with 4 players at ${width}px has no sideways overflow`, async ({ page }) => {
          await setup(page, theme, width);
          const extra = phase === "reveal" ? revealScenario(4)[game] : { players: ids(4), turnId: person(1).id };
          await mockRoom(page, { game, members: 4, extra: { players: ids(4), turnId: person(1).id, ...extra } });
          await expect(page.locator(".online-prompt").first()).toBeVisible({ timeout: 30000 });
          await page.waitForTimeout(250);
          await look(page, `${game}-${phase}`, theme, width);
          expect(await overflowing(page)).toEqual([]);
        });

for (const theme of ["dark", "light"])
  for (const width of widths)
    test(`${theme}: the lounge with 8 players fits at ${width}px, shows 8/8 and no invitation`, async ({ page }) => {
      await setup(page, theme, width);
      await mockRoom(page, { phase: "waiting", members: 8, invite: "tok-123", extra: { capacity: 8, players: ids(8) } });
      await expect(page.getByRole("heading", { name: "At the table" })).toBeVisible({ timeout: 30000 });
      await expect(page.locator(".lounge-roster li")).toHaveCount(8);
      await expect(page.locator(".lounge-roster-heading")).toContainText("8/8");
      await expect(page.getByLabel("Your private invitation")).toHaveCount(0);
      await expect(page.getByRole("button", { name: /Start together/ })).toBeEnabled();
      await look(page, "lounge-8", theme, width);
      expect(await overflowing(page)).toEqual([]);
    });

test("the lounge: two is the minimum, more can join with the link, and the host can start at three", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "waiting", members: 1, invite: "tok-123", extra: { capacity: 8 } });
  await expect(page.getByLabel("Your private invitation")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".lounge-roster-heading")).toContainText("1/8");
  await expect(page.getByText("1 of 2 joined")).toBeVisible();
  await expect(page.getByText("2–8 players")).toBeVisible();
  await expect(page.getByRole("button", { name: /Start together/ })).toBeDisabled();
});
test("the lounge at three: the host can start, the link stays open, and Both Sides sitting out is explained", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "waiting", members: 3, game: "mix", invite: "tok-123", extra: { capacity: 8, mode: "mix" } });
  await expect(page.getByLabel("Your private invitation")).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Anyone with the link can still join, up to 8 players.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Start together/ })).toBeEnabled();
  await expect(page.getByText("Both Sides is for two, so it sits out while three or more play.")).toBeVisible();
});
test("a Both Sides lounge is exactly two: full at two, with no link left to share", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "waiting", members: 2, game: "bothsides", invite: "tok-123", extra: { capacity: 8, mode: "bothsides" } });
  await expect(page.getByRole("heading", { name: "At the table" })).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".lounge-roster-heading")).toContainText("2/2");
  await expect(page.getByLabel("Your private invitation")).toHaveCount(0);
  await expect(page.getByText("2 players", { exact: true })).toBeVisible();
});
test("a guest in the lounge is told the host deals the first card", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "waiting", members: 4, host: false, extra: { capacity: 8 } });
  await expect(page.getByText("Your host will deal the first card when everyone’s here.")).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("button", { name: /Start together/ })).toHaveCount(0);
});

test("someone who joined during the round watches it and plays from the next card", async ({ page }) => {
  await setup(page, "dark", 1440);
  // Four are seated; you are the fourth and joined this round.
  const four = ids(4);
  await mockRoom(page, { game: "rather", members: 4, you: 3, extra: { players: four.slice(0, 3), responded: [four[0]] } });
  await expect(page.getByText("You joined during this round, so you’ll watch this one and play from the next card.")).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("button", { name: /Submit answer/ })).toHaveCount(0);
  await expect(page.locator(".online-choice-buttons button:visible")).toHaveCount(0);
  await expect(page.getByLabel("Players in this room")).toContainText("Joins next card");
  await look(page, "watching", "dark", 1440);
});
test("a joiner watching a connection game sees the card and a note, with no answer buttons", async ({ page }) => {
  await setup(page, "dark", 1440);
  const four = ids(4);
  await mockRoom(page, { game: "knowme", members: 4, you: 3, extra: { players: four.slice(0, 3), turnId: four[1] } });
  await expect(page.getByRole("status").filter({ hasText: "You joined during this round" })).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole("button", { name: /Submit answer/ })).toHaveCount(0);
});

test("reporting at a bigger table asks who first", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { game: "rather", members: 3, extra: { players: ids(3) } });
  await page.getByRole("button", { name: "Report player" }).click({ timeout: 30000 });
  await expect(page.getByRole("heading", { name: "Who are you reporting?" })).toBeVisible();
  await page.getByRole("button", { name: person(2).name, exact: true }).click();
  await expect(page.getByRole("heading", { name: `Report ${person(2).name}` })).toBeVisible();
});
test("reporting with one other person goes straight to the report", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { game: "rather", members: 2 });
  await page.getByRole("button", { name: "Report player" }).click({ timeout: 30000 });
  await expect(page.getByRole("heading", { name: `Report ${person(1).name}` })).toBeVisible();
});

const finished = (n: number, host = true) => ({
  phase: "finished", round: 8, rounds: 8,
  players: ids(n),
  product: {
    version: 3, nightId: "n", preset: "custom", warmup: false, ready: [],
    recap: { rounds: 8, games: ["truth", "never", "lies"], matches: 2, together: 3, correct: 4, guesses: 6 },
    rematchYours: false, rematchMode: "mix", rematchRoomId: null, followUp: false,
    moodProposal: null, moodNotice: null, storyRequest: null,
  },
  ...(host ? {} : {}),
});
test("the end of a night at three: no pair questions, the recap counts every guess, and the host can carry on", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "finished", members: 3, extra: finished(3) });
  await expect(page.getByRole("heading", { name: "That’s the night." })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("One for the table")).toBeVisible();
  await expect(page.getByText("4 correct guesses in 6 guessing rounds")).toBeVisible();
  await expect(page.getByText("Play again sometime?")).toHaveCount(0);
  await expect(page.getByText("Still here for another eight?")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Keep this room" })).toBeVisible();
  await page.getByRole("button", { name: "Choose something else" }).click();
  await expect(page.getByRole("button", { name: /Both Sides/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /Both Sides/ })).toContainText("two players only");
});
test("the end of a night at two keeps the pair features", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "finished", members: 2, extra: finished(2) });
  await expect(page.getByRole("heading", { name: "That’s the night." })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("One for you two")).toBeVisible();
  // The mocked account already counts Ada as a regular, so the pair question has been answered.
  await expect(page.getByRole("heading", { name: "You’re Regulars." })).toBeVisible();
  await expect(page.getByText("Still here for another eight?")).toBeVisible();
});
test("a guest at a finished three-player night is told the host sets up the next game", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { phase: "finished", members: 3, host: false, extra: finished(3) });
  await expect(page.getByText("Your host can set up another game for everyone at this table.")).toBeVisible({ timeout: 30000 });
});

test("last call at four players waits for everyone, then shows all four", async ({ page }) => {
  await setup(page, "dark", 1440);
  const four = ids(4);
  await mockRoom(page, {
    game: "lastcall", members: 4,
    extra: { game: "lastcall", players: four, prompt: { id: "lc", kind: "lastcall", text: "One thing that made you smile tonight." }, yourAnswer: { type: "done", text: "Tonight" }, responded: [four[0], four[1]] },
  });
  await expect(page.getByText("Your Last call is locked. 2 of 4 are in.")).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Everyone’s answers reveal together.")).toBeVisible();
});
test("last call reveals every player's line", async ({ page }) => {
  await setup(page, "dark", 1440);
  const four = ids(4);
  await mockRoom(page, {
    game: "lastcall", members: 4, phase: "reveal",
    extra: {
      game: "lastcall", phase: "reveal", complete: true, players: four,
      prompt: { id: "lc", kind: "lastcall", text: "One thing that made you smile tonight." },
      choices: four.map((id, i) => ({ id, answer: i === 3 ? { type: "pass" } : { type: "done", text: `Line ${i + 1}` } })),
    },
  });
  await expect(page.locator(".last-call-reveal article")).toHaveCount(4, { timeout: 30000 });
});

test("room setup says how many can play each game, and Both Sides is for two", async ({ page }) => {
  await setup(page, "dark", 1440);
  await mockRoom(page, { game: "knowme" });
  await page.getByRole("button", { name: "Leave room" }).click({ timeout: 30000 });
  await page.getByRole("button", { name: "Make it your own", exact: true }).click();
  await expect(page.getByRole("button", { name: "Two Truths and a Lie 2–8 players" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Both Sides 2 players", exact: true })).toBeVisible();
  await expect(page.getByText(/up to 8 can join with the invite link/)).toBeVisible();
  await expect(page.getByText(/Both Sides sits out when three or more play/)).toBeVisible();
  await page.getByRole("button", { name: "Both Sides 2 players", exact: true }).click();
  await expect(page.getByText("Both Sides is a two-player game, so this room stays at two.")).toBeVisible();
});

test("an invitation shows the mood and who is already at the table before sign-in", async ({ page }) => {
  await setup(page, "dark", 1440);
  await signedOut(page);
  await page.route("**/api/invitation", (route) =>
    route.fulfill({
      json: {
        host: { name: "Ada", bio: "", avatar: 2, color: 1 },
        plan: { mode: "mix", heat: "afterdark", deep: false, rounds: 8 },
        table: { players: 3, capacity: 8, started: true },
      },
    }),
  );
  await page.goto(`/?online=${roomId}&invite=tok-123`);
  await expect(page.getByText("Ada saved you a seat.")).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".invite-welcome")).toContainText("Mood: After dark");
  await expect(page.locator(".invite-welcome")).toContainText("Direct, adult questions");
  await expect(page.locator(".invite-welcome")).toContainText("3 of 8 seats taken");
  await expect(page.locator(".invite-welcome")).toContainText("watch the card on the table and play from the next one");
  await look(page, "invite-preview", "dark", 1440);
});

test("the landing page says two to eight can play", async ({ page }) => {
  await signedOut(page);
  await page.goto("/");
  await expect(page.getByText("Twelve card games for adults, two to eight at a table.")).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("2–8 players · Verified accounts")).toBeVisible();
});

test("the member list records the signed-in player first", async () => {
  expect(me.name).toBe(person(0).name);
});
