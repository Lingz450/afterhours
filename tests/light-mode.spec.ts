import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync } from "node:fs";

const shots = process.env.AFTERHOURS_SHOTS;
const me = { id: "00000000-0000-4000-8000-000000000001", name: "Maya", bio: "Here for the stories.", avatar: 0, color: 0 };
const other = { ...me, id: "00000000-0000-4000-8000-000000000002", name: "Ada", avatar: 2, color: 1 };
const roomId = "00000000-0000-4000-8000-000000000009";
const four = ["Quietly, in daily habits", "Out loud, in words", "With small gifts", "In long hugs"];

async function lightTheme(page: Page) {
  await page.addInitScript(() => localStorage.setItem("afterhours-theme", "light"));
}
const picture = async (page: Page, name: string, width: number) => {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: `${shots}/light-${name}-${width}.png`, fullPage: true });
};
/** Every serious or critical WCAG A/AA problem, including colour contrast. */
async function problems(page: Page) {
  const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  return audit.violations
    .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
    .map((v) => `${v.id}: ${v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " | " + (n.any[0]?.message ?? "")).join(" || ")}`);
}

type RoomOptions = { game?: string; phase?: string; host?: boolean; members?: number; invite?: string; outcome?: boolean };
async function room(page: Page, o: RoomOptions = {}) {
  const game = o.game ?? "knowme";
  const cards: Record<string, { text: string; options?: string[] }> = {
    knowme: { text: "What would I pick for an unexpected free afternoon?", options: four },
    rather: { text: "Fly or be invisible", options: ["Fly anywhere", "Turn invisible"] },
    truth: { text: "What’s a red flag you once convinced yourself was charming?" },
    bothsides: { text: "In {whose} case, affection usually shows up…", options: four },
  };
  const state: any = {
    id: roomId, revision: 1, hostId: o.host === false ? other.id : me.id, you: me.id,
    members: [{ ...me, online: true }, { ...other, online: true }].slice(0, o.members ?? 2),
    mode: game, heat: "bold", deep: false, round: o.phase === "finished" ? 16 : 3, rounds: 16, game,
    phase: o.phase ?? "answer", turnId: other.id,
    prompt: o.phase === "finished" || o.phase === "waiting" ? null : { id: "c", kind: game, followUp: "What’s the story behind that?", ...cards[game] },
    exhausted: false, complete: false, responded: [], yourAnswer: null,
    choices: [], outcome: null, messages: [], typing: [],
  };
  if (o.outcome) {
    Object.assign(state, {
      phase: "reveal", complete: true, choicesComplete: true,
      outcome: { passed: false, matches: 1, views: [
        { id: me.id, self: 0, seen: 0, same: true },
        { id: other.id, self: 1, seen: 2, same: false },
      ] },
      choices: [
        { id: me.id, answer: { type: "choice", value: "0:2" } },
        { id: other.id, answer: { type: "choice", value: "1:0" } },
      ],
    });
  }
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
    if (path.endsWith("/account"))
      return route.fulfill({ json: { ok: true, profile: me, adultConfirmed: true } });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: { ok: true, discoverable: true, busy: true, activeRoomId: roomId, requests: [], blocked: [] },
      });
    if (path.endsWith("/players"))
      return route.fulfill({
        json: {
          players: [
            { ...other, online: true, busy: false },
            { ...other, id: "00000000-0000-4000-8000-000000000003", name: "Tayo", bio: "One more round?", online: false, busy: false },
          ],
          hasMore: false,
        },
      });
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(`/?online=${roomId}${o.invite ? `&invite=${o.invite}` : ""}`);
  return state;
}

const widths = [1440, 390, 320];
type Case = { name: string; run: (page: Page) => Promise<void> };
const cases: Case[] = [
  { name: "landing", run: async (page) => { await page.goto("/"); await expect(page.locator(".collection-item").first()).toBeVisible({ timeout: 30000 }); } },
  { name: "sign-in", run: async (page) => { await page.goto("/?deck=together"); await page.getByRole("button", { name: "Play We Belong Together", exact: true }).click(); await expect(page.getByRole("heading", { name: "Welcome back.", exact: true })).toBeVisible({ timeout: 30000 }); } },
  { name: "room-answer-knowme", run: async (page) => { await room(page, { game: "knowme" }); await expect(page.locator(".online-prompt")).toBeVisible({ timeout: 30000 }); } },
  { name: "room-answer-rather", run: async (page) => { await room(page, { game: "rather" }); await expect(page.locator(".online-prompt")).toBeVisible({ timeout: 30000 }); } },
  { name: "room-answer-truth", run: async (page) => { await room(page, { game: "truth" }); await expect(page.locator(".online-prompt")).toBeVisible({ timeout: 30000 }); } },
  { name: "room-bothsides-picked", run: async (page) => { await room(page, { game: "bothsides" }); await page.getByRole("button", { name: /^A / }).click({ timeout: 30000 }); await page.getByRole("button", { name: /^C / }).click(); } },
  { name: "room-bothsides-reveal", run: async (page) => { await room(page, { game: "bothsides", outcome: true }); await expect(page.locator(".bs-panel").first()).toBeVisible({ timeout: 30000 }); } },
  { name: "room-finished-host", run: async (page) => { await room(page, { phase: "finished" }); await expect(page.getByRole("button", { name: "Play again" })).toBeVisible({ timeout: 30000 }); } },
  { name: "room-finished-choosing", run: async (page) => { await room(page, { phase: "finished" }); await page.getByRole("button", { name: "Choose something else" }).click({ timeout: 30000 }); } },
  { name: "room-lounge", run: async (page) => { await room(page, { phase: "waiting", members: 1, invite: "tok-123" }); await expect(page.getByLabel("Your private invitation")).toBeVisible({ timeout: 30000 }); } },
  { name: "setup", run: async (page) => { await room(page, { game: "knowme" }); await page.getByRole("button", { name: "Leave room" }).click({ timeout: 30000 }); await expect(page.getByRole("heading", { name: "What are we playing?" })).toBeVisible({ timeout: 30000 }); } },
  { name: "find-players", run: async (page) => { await room(page, { game: "knowme" }); await page.getByRole("button", { name: "Find players" }).click({ timeout: 30000 }); await page.waitForTimeout(800); } },
  { name: "profile", run: async (page) => { await room(page, { game: "knowme" }); await page.getByRole("button", { name: "Your online profile" }).click({ timeout: 30000 }); await page.waitForTimeout(800); } },
  { name: "shelf", run: async (page) => { await page.goto("/"); if (page.viewportSize()!.width < 768) { await page.locator(".header-menu-trigger").click({ timeout: 30000 }); await page.getByRole("menuitem", { name: /Your cards/ }).click(); } else await page.getByRole("button", { name: /Your cards/ }).first().click({ timeout: 30000 }); await page.waitForTimeout(800); } },
  { name: "room-chat-open", run: async (page) => { await room(page, { game: "knowme" }); await page.getByText("Chat & voice", { exact: true }).first().click({ timeout: 30000 }); await page.waitForTimeout(600); } },
];

for (const width of widths)
  for (const c of cases)
    test(`light mode: ${c.name} at ${width}px has no serious accessibility or contrast problems`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await lightTheme(page);
      await c.run(page);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      await picture(page, c.name, width);
      expect(await problems(page)).toEqual([]);
      // If the page scrolls sideways, say which elements stick out.
      const sideways = await page.evaluate(() => {
        if (document.documentElement.scrollWidth <= innerWidth) return "";
        const rows: string[] = [`scrollWidth ${document.documentElement.scrollWidth} > ${innerWidth}`];
        for (const el of document.querySelectorAll("body *")) {
          const box = el.getBoundingClientRect();
          if (box.width > 0 && box.right > innerWidth + 0.5)
            rows.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} right=${Math.round(box.right)}`);
        }
        return rows.slice(0, 8).join(" | ");
      });
      expect(sideways).toBe("");
    });
