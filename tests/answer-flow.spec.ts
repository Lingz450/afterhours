import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";

const shots = process.env.AFTERHOURS_SHOTS;
const me = { id: "00000000-0000-4000-8000-000000000001", name: "Maya", bio: "", avatar: 0, color: 0 };
const other = { ...me, id: "00000000-0000-4000-8000-000000000002", name: "Ada", avatar: 2, color: 1 };
const roomId = "00000000-0000-4000-8000-000000000009";
const four = ["Quietly, in daily habits", "Out loud, in words", "With small gifts", "In long hugs"];

const cards: Record<string, { text: string; options?: string[] }> = {
  knowme: { text: "What would I pick for an unexpected free afternoon?", options: four },
  together: { text: "We get one free evening. Where are we going?", options: four },
  bothsides: { text: "In {whose} case, affection usually shows up…", options: four },
  rather: { text: "Fly or be invisible", options: ["Fly anywhere", "Turn invisible"] },
  never: { text: "Never have I ever sent a text to the wrong person." },
  likely: { text: "Who is most likely to cry at a wedding?" },
};

async function room(page: Page, game: string) {
  const actions: Record<string, any>[] = [];
  const state: any = {
    id: roomId, revision: 1, hostId: me.id, you: me.id,
    members: [{ ...me, online: true }, { ...other, online: true }],
    mode: game, heat: "bold", deep: false, round: 3, rounds: 16, game,
    phase: "answer", turnId: other.id,
    prompt: { id: "c", kind: game, followUp: "Why?", ...cards[game] },
    exhausted: false, complete: false, responded: [], yourAnswer: null,
    choices: [], outcome: null, messages: [], typing: [],
  };
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      json: new URL(route.request().url()).pathname.endsWith("/token")
        ? { token: "ui.only.fake-token" }
        : {
            user: { id: "ui-only", name: me.name, email: "maya@example.invalid", emailVerified: true },
            session: { id: "s", userId: "ui-only", token: "s", expiresAt: new Date(Date.now() + 86400000).toISOString() },
          },
    }),
  );
  await page.route("**/api/online/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON();
    if (path.endsWith("/account"))
      return route.fulfill({ json: { ok: true, profile: me, adultConfirmed: true } });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: { ok: true, discoverable: false, busy: true, activeRoomId: roomId, requests: [], blocked: [] },
      });
    if (body?.action === "answer") {
      actions.push(body);
      state.yourAnswer = body.input.answer;
      state.responded = [me.id];
      state.revision += 1;
    }
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(`/?online=${roomId}`);
  return { state, actions };
}

for (const game of ["knowme", "together"])
  test(`${game}: pick, change your mind, submit, then change the submitted answer before the partner does`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const mock = await room(page, game);
    const option = (letter: string) => page.getByRole("button", { name: new RegExp(`^${letter} `) });
    const submit = page.getByRole("button", { name: "Submit answer", exact: true });

    await expect(submit).toBeDisabled({ timeout: 30000 });
    await option("A").click();
    await option("C").click();
    await expect(option("A")).toHaveAttribute("aria-pressed", "false");
    await expect(option("C")).toHaveAttribute("aria-pressed", "true");
    // Choosing does not send anything: it is only sent on Submit.
    expect(mock.actions).toHaveLength(0);

    await submit.click();
    await expect(page.getByText(/Your answer is in\. You can change it until Ada submits\./)).toBeVisible();
    expect(mock.actions).toHaveLength(1);
    expect(mock.actions[0]).toMatchObject({ action: "answer", input: { round: 3, answer: { type: "choice", value: 2 } } });
    await expect(option("A")).toBeDisabled();

    await page.getByRole("button", { name: "Change my answer", exact: true }).click();
    await expect(option("C")).toHaveAttribute("aria-pressed", "true");
    await option("D").click();
    await page.getByRole("button", { name: "Submit answer", exact: true }).click();
    expect(mock.actions).toHaveLength(2);
    expect(mock.actions[1].input.answer).toEqual({ type: "choice", value: 3 });
  });

test("changing your mind and keeping the first answer sends nothing", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mock = await room(page, "knowme");
  await page.getByRole("button", { name: /^B / }).click();
  await page.getByRole("button", { name: "Submit answer", exact: true }).click();
  await page.getByRole("button", { name: "Change my answer", exact: true }).click();
  await page.getByRole("button", { name: /^D / }).click();
  await page.getByRole("button", { name: "Keep my first answer", exact: true }).click();
  expect(mock.actions).toHaveLength(1);
  await expect(page.getByText(/Your answer is in/)).toBeVisible();
});

test("older games: pick, change, submit, and a submitted choice can be changed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mock = await room(page, "rather");
  const buttons = page.locator(".online-choice-buttons button");
  await expect(buttons).toHaveCount(2);
  await buttons.first().click();
  await buttons.last().click();
  expect(mock.actions).toHaveLength(0);
  await page.getByRole("button", { name: "Submit answer", exact: true }).click();
  expect(mock.actions[0].input.answer).toEqual({ type: "choice", value: 1 });
  await page.getByRole("button", { name: "Change my answer", exact: true }).click();
  await buttons.first().click();
  await page.getByRole("button", { name: "Submit answer", exact: true }).click();
  expect(mock.actions[1].input.answer).toEqual({ type: "choice", value: 0 });
});

test("both sides: answers can be changed after submitting, until the partner submits", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mock = await room(page, "bothsides");
  await page.getByRole("button", { name: /^A / }).click(); // about me
  await page.getByRole("button", { name: /^C / }).click(); // about Ada
  await page.getByRole("button", { name: "Submit answers", exact: true }).click();
  expect(mock.actions[0].input.answer).toEqual({ type: "choice", value: "0:2" });
  await page.getByRole("button", { name: "Change my answers", exact: true }).click();
  await page.getByRole("button", { name: /^B / }).click(); // about me, again
  await page.getByRole("button", { name: /^C / }).click(); // about Ada
  await page.getByRole("button", { name: "Submit answers", exact: true }).click();
  expect(mock.actions[1].input.answer).toEqual({ type: "choice", value: "1:2" });
});

// A round should fit on one screen: no scrolling to reach the answers or Submit.
for (const game of ["knowme", "together", "bothsides"])
  test(`${game}: the card, four answers and Submit fit on a laptop screen without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await room(page, game);
    await page.getByRole("button", { name: /^A / }).click();
    const submit = page.getByRole("button", { name: /^Submit answers?$/ });
    // Both Sides asks twice; its second step has the Submit button.
    if (game === "bothsides") await page.getByRole("button", { name: /^C / }).click();
    const box = (await submit.boundingBox())!;
    expect(box.y + box.height, `${game}: Submit bottom edge`).toBeLessThanOrEqual(768);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: `${shots}/fit-${game}-1366.png` });
    }
  });

for (const width of [390, 768])
  test(`answers sit two to a row at ${width}px, and a phone round needs little scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1024 });
    await room(page, "knowme");
    await expect(page.locator(".online-play .connection-option")).toHaveCount(4, { timeout: 30000 });
    const tops = await page
      .locator(".online-play .connection-option")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(tops).toHaveLength(4);
    // A and B share a row, C and D share the next.
    expect(Math.abs(tops[0] - tops[1])).toBeLessThanOrEqual(2);
    expect(Math.abs(tops[2] - tops[3])).toBeLessThanOrEqual(2);
    expect(tops[2]).toBeGreaterThan(tops[0]);
    await page.getByRole("button", { name: /^A / }).click();
    const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(audit.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: `${shots}/answers-two-per-row-${width}.png`, fullPage: true });
    }
  });

test("Two Truths and a Lie keeps its three statements in one column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const mock = await room(page, "knowme");
  Object.assign(mock.state, {
    game: "lies", mode: "lies", turnId: me.id,
    prompt: { id: "l", kind: "lies", text: "Two truths. One convincing lie.", options: ["I can juggle.", "I met a president.", "I have a twin."] },
  });
  await page.reload();
  await expect(page.locator(".online-play .connection-option")).toHaveCount(3, { timeout: 30000 });
  const tops = await page
    .locator(".online-play .connection-option")
    .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(tops).toHaveLength(3);
  expect(tops[1]).toBeGreaterThan(tops[0]);
  expect(tops[2]).toBeGreaterThan(tops[1]);
});

for (const game of ["knowme", "rather", "bothsides"])
  test(`${game}: on a wide screen the card sits beside the answers and fills the width`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await room(page, game);
    const prompt = page.locator(".online-play .online-prompt").first();
    await expect(prompt).toBeVisible({ timeout: 30000 });
    const answers = page
      .locator(game === "rather" ? ".online-choice-buttons" : ".connection-options, .bs-answer")
      .first();
    const a = (await prompt.boundingBox())!;
    const b = (await answers.boundingBox())!;
    // Side by side: the answers start to the right of the card, at the same height.
    expect(b.x, `${game}: answers start right of the card`).toBeGreaterThanOrEqual(a.x + a.width - 2);
    expect(Math.abs(b.y - a.y), `${game}: same top`).toBeLessThan(120);
    // And the pair uses the width: well beyond the old 760px column.
    expect(b.x + b.width - a.x).toBeGreaterThan(900);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await page.screenshot({ path: `${shots}/wide-${game}-1440.png` });
    }
  });
