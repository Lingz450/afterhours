import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";
import { mockRoom, person, signedOut } from "./helpers/mock-app";

// Hot Takes, Mind Meld, Who Said It? and Rank It on screen, with mocked rooms.
const shots = process.env.AFTERHOURS_SHOTS;
const ids = (n: number) => Array.from({ length: n }, (_, i) => person(i).id);
const choice = (id: string, value: unknown) => ({ id, answer: { type: "choice", value } });
const said = (id: string, text: string) => ({ id, answer: { type: "done", text } });

async function setup(page: Page, theme = "dark", width = 1440) {
  await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((t) => localStorage.setItem("afterhours-theme", t), theme);
}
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
const picture = async (page: Page, name: string) => {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true });
};

const lines = [
  { index: 0, text: "I once adopted a goose." },
  { index: 1, text: "I can’t whistle." },
  { index: 2, text: "I hid from a mascot." },
  { index: 3, text: "I own six umbrellas." },
];
const reveals = (n: number): Record<string, Record<string, unknown>> => {
  const all = ids(n);
  return {
    takes: {
      phase: "reveal", complete: true, choicesComplete: true, responded: all,
      choices: all.map((id, i) => choice(id, i % 4)),
      outcome: {
        passed: false, agree: Math.ceil(n / 2), disagree: Math.floor(n / 2), split: true, unanimous: false,
        steps: [0, 1, 2, 3].map((value) => ({ value, ids: all.filter((_, i) => i % 4 === value) })),
      },
    },
    meld: {
      phase: "reveal", complete: true, choicesComplete: true, responded: all,
      choices: all.map((id, i) => said(id, i < 2 ? "Sunshine" : ["Rain", "Pancakes", "Quiet", "Sofa"][i % 4])),
      outcome: { passed: false, matched: true, everyone: false, melds: [{ word: "Sunshine", ids: all.slice(0, 2) }] },
    },
    rank: {
      phase: "reveal", complete: true, choicesComplete: true, responded: all,
      choices: all.map((id, i) => choice(id, i % 2 ? "1,0,2,3" : "0,1,3,2")),
      outcome: {
        passed: false, consensus: [0, 1, 2, 3], totals: [9, 7, 4, 2],
        closest: all.map((id, i) => ({ id, match: 100 - i * 12 })),
        twins: { a: all[0], b: all[2], match: 88 },
      },
    },
    whosaid: {
      phase: "reveal", complete: true, choicesComplete: true, responded: all,
      choices: all.map((id, i) => said(id, lines[i % 4].text)),
      reflections: all.map((id) => ({ id, answer: { type: "guess", map: Object.fromEntries(all.filter((x) => x !== id).slice(0, lines.length - 1).map((x, i) => [String(i), x])) } })),
      outcome: {
        passed: false,
        reveal: all.slice(0, 4).map((id, i) => ({ index: i, authorId: id, text: lines[i].text })),
        scores: all.map((id, i) => ({ id, right: i % 4, of: 3 })),
        caught: all.map((id) => ({ id, caught: 1, of: 3 })),
      },
    },
  };
};

for (const count of [3, 4]) {
  test(`Hot Takes with ${count}: pick a step, submit, and the split is explained`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "takes", members: count, extra: { players: ids(count) } });
    await expect(page.locator(".online-prompt-takes")).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeDisabled();
    await page.getByRole("button", { name: /^.*Lean disagree/ }).click();
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeEnabled();
    await expect(page.getByText("Answers stay private until everyone submits.")).toBeVisible();
  });
  test(`Hot Takes reveal with ${count} shows every step and who is on it`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "takes", members: count, extra: { players: ids(count), ...reveals(count).takes } });
    await expect(page.getByText(/A split room:/)).toBeVisible({ timeout: 30000 });
    await expect(page.locator(".party-takes > li")).toHaveCount(4);
    await expect(page.locator(".party-takes")).toContainText(person(0).name);
  });
  test(`Mind Meld with ${count}: type a word, submit, and see who matched`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "meld", members: count, extra: { players: ids(count) } });
    const input = page.getByLabel("Your word");
    await expect(input).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeDisabled();
    await input.fill("Sunshine");
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeEnabled();
    await expect(page.getByText("8/24")).toBeVisible();
  });
  test(`Mind Meld reveal with ${count} marks the matching words`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "meld", members: count, extra: { players: ids(count), ...reveals(count).meld } });
    await expect(page.getByText(/Melded: “Sunshine”/)).toBeVisible({ timeout: 30000 });
    await expect(page.locator(".party-words li")).toHaveCount(count);
    await expect(page.locator(".party-words .is-meld")).toHaveCount(2);
  });
  test(`Rank It with ${count}: tap four in order, undo one, and submit`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "rank", members: count, extra: { players: ids(count) } });
    await expect(page.locator(".online-prompt-rank")).toBeVisible({ timeout: 30000 });
    const item = (name: string) => page.getByRole("button", { name: new RegExp(name) });
    await item("Film marathon").click();
    await item("Lazy brunch").click();
    await item("Trying a new restaurant").click();
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeDisabled();
    await expect(item("Film marathon")).toContainText("1");
    await expect(item("Lazy brunch")).toContainText("2");
    // Taking one back frees its place; the others keep their order.
    await item("Lazy brunch").click();
    await expect(item("Trying a new restaurant")).toContainText("2");
    await item("Lazy brunch").click();
    await item("Long countryside walk").click();
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeEnabled();
    await page.getByRole("button", { name: "Start again" }).click();
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeDisabled();
  });
  test(`Rank It reveal with ${count} shows the room's order and who ranked alike`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "rank", members: count, extra: { players: ids(count), ...reveals(count).rank } });
    await expect(page.getByText(/The room’s first pick: Lazy brunch/)).toBeVisible({ timeout: 30000 });
    await expect(page.locator(".party-consensus li")).toHaveCount(4);
    await expect(page.locator(".party-alike")).toContainText("Most alike");
    await expect(page.locator(".party-orders li")).toHaveCount(count);
  });
  test(`Who Said It? with ${count + 1}: write a line, then guess`, async ({ page }) => {
    await setup(page);
    await mockRoom(page, { game: "whosaid", members: count + 1, extra: { players: ids(count + 1) } });
    const box = page.getByLabel("Your line");
    await expect(box).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeDisabled();
    await box.fill("I once adopted a goose.");
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeEnabled();
  });
}

test("Who Said It? guessing: every other line needs a different writer before you can lock", async ({ page }) => {
  await setup(page);
  await mockRoom(page, {
    game: "whosaid", members: 4,
    extra: { phase: "guess", choicesComplete: true, players: ids(4), lines, yourLine: 1, yourAnswer: { type: "done", text: lines[1].text } },
  });
  await expect(page.getByRole("heading", { name: /My most useless talent/ })).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".party-guess li")).toHaveCount(4);
  await expect(page.locator(".party-guess .is-yours")).toContainText("Your line");
  const lock = page.getByRole("button", { name: /Lock my guesses/ });
  await expect(lock).toBeDisabled();
  const names = [person(1).name, person(2).name, person(3).name];
  for (const [i, line] of [0, 2, 3].entries()) {
    await page.getByRole("combobox", { name: `Who wrote line ${line + 1}?` }).click();
    await page.getByRole("option", { name: names[i === 0 ? 0 : 0] }).click();
  }
  // The same person for every line is refused.
  await expect(page.getByText("Give every line a different writer.")).toBeVisible();
  await expect(lock).toBeDisabled();
  for (const [i, line] of [2, 3].entries()) {
    await page.getByRole("combobox", { name: `Who wrote line ${line + 1}?` }).click();
    await page.getByRole("option", { name: names[i + 1] }).click();
  }
  await expect(lock).toBeEnabled();
  await picture(page, "party-dark-whosaid-guess-1440");
});
test("Who Said It? sends the guesses as one map when locked", async ({ page }) => {
  await setup(page);
  const sent: any[] = [];
  await mockRoom(page, {
    game: "whosaid", members: 3,
    extra: { phase: "guess", choicesComplete: true, players: ids(3), lines: lines.slice(0, 3), yourLine: 0, yourAnswer: { type: "done", text: "x" } },
  });
  await page.route("**/api/online/room", async (route) => {
    const body = route.request().postDataJSON();
    if (body?.action === "reflect") sent.push(body);
    return route.fallback();
  });
  await page.getByRole("combobox", { name: "Who wrote line 2?" }).click();
  await page.getByRole("option", { name: person(1).name }).click();
  await page.getByRole("combobox", { name: "Who wrote line 3?" }).click();
  await page.getByRole("option", { name: person(2).name }).click();
  await page.getByRole("button", { name: /Lock my guesses/ }).click();
  await expect.poll(() => sent.length).toBeGreaterThan(0);
  expect(sent[0].input.answer).toEqual({ type: "guess", map: { "1": person(1).id, "2": person(2).id } });
});
test("Who Said It? reveal names each writer, who spotted them, and the scores", async ({ page }) => {
  await setup(page);
  await mockRoom(page, { game: "whosaid", members: 4, extra: { players: ids(4), ...reveals(4).whosaid } });
  await expect(page.locator(".party-lines li")).toHaveCount(4, { timeout: 30000 });
  await expect(page.locator(".party-lines")).toContainText(person(0).name);
  await expect(page.locator(".party-scores li")).toHaveCount(4);
  await expect(page.getByText(/knew the room best/)).toBeVisible();
});
test("a player who joined this round watches a party game, with no way to answer", async ({ page }) => {
  await setup(page);
  await mockRoom(page, { game: "meld", members: 4, you: 3, extra: { players: ids(4).slice(0, 3) } });
  await expect(page.getByText("You joined during this round, so you’ll watch this one and play from the next card.")).toBeVisible({ timeout: 30000 });
  await expect(page.getByLabel("Your word")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Submit answer/ })).toHaveCount(0);
});

test("the lounge: Who Said It? waits for a third player, and the others start at two", async ({ page }) => {
  await setup(page);
  await mockRoom(page, { phase: "waiting", members: 2, game: "whosaid", invite: "t", extra: { mode: "whosaid", capacity: 8, minPlayers: 2 } });
  await expect(page.getByRole("heading", { name: "At the table" })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("2 of 3 joined")).toBeVisible();
  await expect(page.getByText("3–8 players")).toBeVisible();
  await expect(page.getByRole("button", { name: /Start together/ })).toBeDisabled();
  await page.goto("about:blank");
});
test("the lounge: Who Said It? starts at three", async ({ page }) => {
  await setup(page);
  await mockRoom(page, { phase: "waiting", members: 3, game: "whosaid", invite: "t", extra: { mode: "whosaid", capacity: 8, minPlayers: 2 } });
  await expect(page.getByRole("button", { name: /Start together/ })).toBeEnabled({ timeout: 30000 });
});
test("the lounge: Hot Takes starts at two", async ({ page }) => {
  await setup(page);
  await mockRoom(page, { phase: "waiting", members: 2, game: "takes", invite: "t", extra: { mode: "takes", capacity: 8, minPlayers: 2 } });
  await expect(page.getByRole("button", { name: /Start together/ })).toBeEnabled({ timeout: 30000 });
  await expect(page.getByText("2–8 players")).toBeVisible();
});

test("room setup lists the four new games with their sizes", async ({ page }) => {
  await setup(page);
  await mockRoom(page, { game: "knowme" });
  await page.getByRole("button", { name: "Leave room" }).click({ timeout: 30000 });
  await page.getByRole("button", { name: "Make it your own", exact: true }).click();
  await expect(page.getByRole("button", { name: "Hot Takes 2–8 players" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mind Meld 2–8 players" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Rank It 2–8 players" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Who Said It? 3–8 players" })).toBeVisible();
  await page.getByRole("button", { name: "Who Said It? 3–8 players" }).click();
  await expect(page.getByText(/Who Said It\? needs at least three players/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Mix all twelve" })).toBeVisible();
});
test("the landing page shows all twelve games", async ({ page }) => {
  await signedOut(page);
  await page.goto("/");
  await expect(page.getByText("Twelve ways to play.")).toBeVisible({ timeout: 30000 });
  for (const name of ["Hot Takes", "Mind Meld", "Who Said It?", "Rank It"])
    await expect(page.getByRole("button", { name: `Play ${name}` })).toBeVisible();
  await expect(page.getByRole("button", { name: "Play Mix all twelve" })).toBeVisible();
});

for (const theme of ["dark", "light"])
  for (const width of [1440, 390, 320])
    for (const game of ["takes", "meld", "whosaid", "rank"])
      for (const phase of ["answer", "reveal"])
        test(`${theme}: ${game} ${phase} with 4 players at ${width}px has no sideways overflow`, async ({ page }) => {
          await setup(page, theme, width);
          const extra = phase === "reveal" ? reveals(4)[game] : {};
          await mockRoom(page, { game, members: 4, extra: { players: ids(4), ...extra } });
          await expect(page.locator(`.online-prompt-${game}`)).toBeVisible({ timeout: 30000 });
          await page.waitForTimeout(250);
          await picture(page, `party-${theme}-${game}-${phase}-${width}`);
          expect(await overflowing(page)).toEqual([]);
        });

/** Every serious or critical WCAG A/AA problem, including colour contrast. */
async function problems(page: Page) {
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return audit.violations
    .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
    .map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ") + " | " + (n.any[0]?.message ?? "")).join(" || ")}`);
}
for (const theme of ["dark", "light"])
  for (const width of [1440, 390])
    for (const game of ["takes", "meld", "whosaid", "rank"])
      for (const phase of ["answer", "reveal"])
        test(`${theme}: ${game} ${phase} at ${width}px has no serious accessibility or contrast problems`, async ({ page }) => {
          await setup(page, theme, width);
          const extra = phase === "reveal" ? reveals(4)[game] : {};
          await mockRoom(page, { game, members: 4, extra: { players: ids(4), ...extra } });
          await expect(page.locator(`.online-prompt-${game}`)).toBeVisible({ timeout: 30000 });
          await page.waitForTimeout(250);
          expect(await problems(page)).toEqual([]);
        });
for (const theme of ["dark", "light"])
  test(`${theme}: the Who Said It? guessing step has no serious accessibility or contrast problems`, async ({ page }) => {
    await setup(page, theme);
    await mockRoom(page, {
      game: "whosaid", members: 4,
      extra: { phase: "guess", choicesComplete: true, players: ids(4), lines, yourLine: 1, yourAnswer: { type: "done", text: lines[1].text } },
    });
    await expect(page.locator(".party-guess li")).toHaveCount(4, { timeout: 30000 });
    await picture(page, `party-${theme}-whosaid-guess-1440`);
    expect(await problems(page)).toEqual([]);
  });
