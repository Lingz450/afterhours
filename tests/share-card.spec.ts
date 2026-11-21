import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import {
  SHARE_HEIGHT,
  SHARE_WIDTH,
  fitText,
  shareCardText,
  shareSpecFromRoom,
  wrapLines,
} from "../src/lib/share-card";
import { games } from "../src/data/prompts";

const shots = process.env.AFTERHOURS_SHOTS;
// Fixed-width stand-in for a font: every letter is size px wide.
const measure = (text: string, size: number) => text.length * size;

test("long text wraps by word and a single huge word is split instead of overflowing", () => {
  expect(wrapLines((s) => s.length * 10, "one two three four", 100)).toEqual([
    "one two",
    "three four",
  ]);
  const lines = wrapLines((s) => s.length * 10, "supercalifragilistic", 80);
  expect(lines.length).toBeGreaterThan(1);
  expect(lines.every((l) => l.length * 10 <= 80)).toBe(true);
  expect(lines.join("")).toBe("supercalifragilistic");
});

test("the question shrinks to fit, and only truncates as a last resort", () => {
  const fits = fitText(measure, "Short one", { width: 600, height: 400 }, { max: 60, min: 30, lineHeight: 1.2 });
  expect(fits).toMatchObject({ size: 60, truncated: false });
  const shrunk = fitText(
    measure,
    "word ".repeat(30).trim(),
    { width: 600, height: 300 },
    { max: 60, min: 30, lineHeight: 1.2 },
  );
  expect(shrunk.size).toBeLessThan(60);
  expect(shrunk.lines.length * shrunk.size * 1.2).toBeLessThanOrEqual(300);
  const cut = fitText(
    measure,
    "word ".repeat(400).trim(),
    { width: 600, height: 200 },
    { max: 60, min: 30, lineHeight: 1.2 },
  );
  expect(cut.truncated).toBe(true);
  expect(cut.lines.at(-1)).toMatch(/…$/);
  expect(cut.lines.length * 30 * 1.2).toBeLessThanOrEqual(200);
});

test("the picture holds only the card: Both Sides is worded for 'you' and no names appear", () => {
  const spec = {
    game: "bothsides" as const,
    heat: "bold" as const,
    text: "What’s {whose} texting style, really?",
    options: ["Fast", " Slow ", "", "Voice notes", "Memes", "Extra fifth"],
  };
  expect(shareCardText(spec)).toEqual({
    text: "What’s your texting style, really?",
    options: ["Fast", "Slow", "Voice notes", "Memes"],
  });
  // What is built from a live room: no members, answers, ids or chat.
  const room: any = {
    game: "bothsides",
    heat: "bold",
    phase: "answer",
    prompt: { id: "x", kind: "bothsides", text: spec.text, options: ["A", "B", "C", "D"] },
    members: [{ id: "u1", name: "Maya" }],
    yourAnswer: { type: "choice", value: "1:2" },
    messages: [{ text: "secret chat" }],
    id: "room-123",
  };
  const built = shareSpecFromRoom(room)!;
  const json = JSON.stringify(built);
  for (const leak of ["Maya", "u1", "1:2", "secret chat", "room-123"])
    expect(json).not.toContain(leak);
  expect(Object.keys(built).sort()).toEqual(["game", "heat", "options", "text"]);
  // Players' own writing and idle rooms are never shareable.
  expect(shareSpecFromRoom({ ...room, game: "lies" })).toBeNull();
  expect(shareSpecFromRoom({ ...room, phase: "waiting" })).toBeNull();
  expect(shareSpecFromRoom({ ...room, prompt: null })).toBeNull();
  expect(shareSpecFromRoom({ ...room, game: "rather", prompt: { ...room.prompt, options: ["x", "y"] } })?.text).toBe("Would you rather…");
});

const me = { id: "00000000-0000-4000-8000-000000000001", name: "Maya", bio: "", avatar: 0, color: 0 };
const other = { ...me, id: "00000000-0000-4000-8000-000000000002", name: "Ada", avatar: 2, color: 1 };
const roomId = "00000000-0000-4000-8000-000000000009";

async function mockRoom(page: Page, game = "bothsides") {
  const prompt =
    game === "rather"
      ? { id: "c", kind: "rather", text: "Fly or be invisible", options: ["Fly anywhere", "Turn invisible"] }
      : {
          id: "c",
          kind: "bothsides",
          text: "What’s {whose} texting style, really?",
          options: ["Replies in seconds, every time", "Vanishes for hours, then writes an essay", "Sends voice notes instead of typing", "Answers with memes and nothing else"],
          followUp: "What’s the funniest text mix-up you’ve had?",
        };
  const state = {
    id: roomId, revision: 1, hostId: me.id, you: me.id,
    members: [{ ...me, online: true }, { ...other, online: true }],
    mode: game, heat: "afterdark", deep: false, round: 1, rounds: 8, game,
    phase: "answer", turnId: me.id, prompt,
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
    if (path.endsWith("/account"))
      return route.fulfill({ json: { ok: true, profile: me, adultConfirmed: true } });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: { ok: true, discoverable: false, busy: true, activeRoomId: roomId, requests: [], blocked: [] },
      });
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(`/?online=${roomId}`);
}

const sharePicture = (page: Page) =>
  page.evaluate(async () => {
    const file = (window as any).__shared?.[0] as File | undefined;
    if (!file) return null;
    const bitmap = await createImageBitmap(file);
    const buffer = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (const byte of buffer) binary += String.fromCharCode(byte);
    return {
      name: file.name,
      type: file.type,
      width: bitmap.width,
      height: bitmap.height,
      png: buffer.slice(0, 8).join(","),
      base64: btoa(binary),
    };
  });

for (const game of ["bothsides", "rather"])
  test(`${game}: the share control sends one PNG of the card through the phone's share sheet`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 950 });
    await page.addInitScript(() => {
      (window as any).__shared = [];
      Object.assign(navigator, {
        canShare: () => true,
        share: async (data: ShareData) => {
          (window as any).__shared.push(...(data.files ?? []));
        },
      });
    });
    await mockRoom(page, game);
    const button = page.getByRole("button", { name: "Share this card as an image", exact: true });
    await expect(button).toBeVisible();
    await expect(
      page.getByText("Only the card goes out, as a picture. No names, answers or chat."),
    ).toBeVisible();
    await button.click();
    await expect(page.getByText("Shared.", { exact: true })).toBeVisible();
    const picture = await sharePicture(page);
    expect(picture).toMatchObject({
      name: `afterhours-${game}.png`,
      type: "image/png",
      width: SHARE_WIDTH,
      height: SHARE_HEIGHT,
      png: "137,80,78,71,13,10,26,10",
    });
    if (shots && picture) {
      mkdirSync(shots, { recursive: true });
      writeFileSync(`${shots}/share-${game}.png`, Buffer.from(picture.base64, "base64"));
      await page.screenshot({ path: `${shots}/share-control-${game}.png`, fullPage: true });
    }
    const audit = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(audit.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  });

test("browsers that cannot share files save the PNG instead", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.addInitScript(() => {
    Object.assign(navigator, { canShare: undefined, share: undefined });
  });
  await mockRoom(page);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Share this card as an image", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("afterhours-bothsides.png");
  await expect(page.getByText("Saved to your device. Share it from there.")).toBeVisible();
});

test("closing the share sheet is not an error", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 950 });
  await page.addInitScript(() => {
    Object.assign(navigator, {
      canShare: () => true,
      share: async () => {
        throw new DOMException("closed", "AbortError");
      },
    });
  });
  await mockRoom(page);
  await page.getByRole("button", { name: "Share this card as an image", exact: true }).click();
  await expect(page.locator(".share-card-status")).toHaveText("");
});

test("every game's card renders as a full-size picture with its own flame", async ({ page }) => {
  test.skip(!shots, "set AFTERHOURS_SHOTS to keep the pictures for review");
  await page.goto("/");
  const results = await page.evaluate(async (ids) => {
    const { renderShareCard } = await import("/src/lib/share-card.ts");
    const longOptions = [
      "Replies in seconds, every time and then some",
      "Vanishes for hours, then writes an essay that nobody asked for",
      "Sends voice notes instead of typing anything at all",
      "Answers with memes and nothing else",
    ];
    const out: Record<string, string> = {};
    for (const game of ids) {
      const blob = await renderShareCard({
        game,
        heat: "bold",
        text:
          game === "rather"
            ? "Would you rather…"
            : game === "bothsides"
              ? "What’s {whose} texting style, really?"
              : "What’s a red flag you once convinced yourself was charming?",
        options:
          game === "rather" ? ["Fly anywhere you like", "Be invisible for a day"] : ["truth", "never", "likely"].includes(game) ? undefined : longOptions,
      });
      const buffer = new Uint8Array(await blob.arrayBuffer());
      let binary = "";
      for (const b of buffer) binary += String.fromCharCode(b);
      out[game] = btoa(binary);
    }
    return out;
  }, games.map((g) => g.id));
  mkdirSync(shots!, { recursive: true });
  for (const [game, data] of Object.entries(results)) {
    writeFileSync(`${shots}/card-${game}.png`, Buffer.from(data, "base64"));
    expect(data.length).toBeGreaterThan(20000);
  }
  expect(Object.keys(results)).toHaveLength(8);
});
