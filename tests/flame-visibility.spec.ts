import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";

const shots = process.env.AFTERHOURS_SHOTS;
const me = { id: "00000000-0000-4000-8000-000000000001", name: "Maya", bio: "", avatar: 0, color: 0 };
const other = { ...me, id: "00000000-0000-4000-8000-000000000002", name: "Ada", avatar: 2, color: 1 };
const roomId = "00000000-0000-4000-8000-000000000009";
const four = ["Quietly, in daily habits", "Out loud, in words", "With small gifts", "In long hugs"];

const prompts: Record<string, { text: string; options?: string[] }> = {
  truth: { text: "What’s a red flag you once convinced yourself was charming?" },
  never: { text: "Never have I ever sent a text to the wrong person." },
  likely: { text: "Who is most likely to cry at a wedding?" },
  rather: { text: "Fly anywhere or be invisible", options: ["Fly anywhere", "Turn invisible"] },
  lies: { text: "Two truths. One convincing lie.", options: ["I can juggle.", "I met a president.", "I have a twin."] },
  knowme: { text: "What would I pick for an unexpected free afternoon?", options: four },
  together: { text: "We get one free evening. Where are we going?", options: four },
  bothsides: { text: "In your case, affection usually shows up…", options: four },
  takes: { text: "Cereal is a perfectly good dinner.", options: ["Strongly agree", "Lean agree", "Lean disagree", "Strongly disagree"] },
  meld: { text: "A word for a perfect Sunday.", options: [] },
  whosaid: { text: "My most useless talent is…", options: [] },
  rank: { text: "Rank these weekend plans from best to worst.", options: four },
};

async function room(page: Page, game: string) {
  const state = {
    id: roomId, revision: 1, hostId: me.id, you: me.id,
    members: [{ ...me, online: true }, { ...other, online: true }],
    mode: game, heat: "bold", deep: false, round: 1, rounds: 16, game,
    phase: "answer", turnId: other.id,
    prompt: { id: "c", kind: game, followUp: "Why?", ...prompts[game] },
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

for (const game of Object.keys(prompts))
  test(`${game}: the room card carries its neon flame and the flame stands out against the card`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await room(page, game);
    const card = page.locator(".online-prompt").first();
    await expect(card).toBeVisible();
    // The flame is drawn: edge, travelling light, embers and four wisps.
    const flame = card.locator(".flame-frame");
    await expect(flame).toHaveCount(1);
    await expect(flame.locator(".flame-edge-runner")).toHaveCount(1);
    await expect(flame.locator(".flame-wisp")).toHaveCount(4);
    const { ratio, bg, primary } = await card.evaluate((el) => {
      const rgb = (value: string) =>
        value.match(/[\d.]+/g)!.slice(0, 3).map(Number);
      const luminance = ([r, g, b]: number[]) => {
        const [lr, lg, lb] = [r, g, b].map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return lr * 0.2126 + lg * 0.7152 + lb * 0.0722;
      };
      const frame = el.querySelector(".flame-frame") as HTMLElement;
      const probe = document.createElement("i");
      probe.style.color = getComputedStyle(frame).getPropertyValue("--flame-primary");
      document.body.append(probe);
      const flameColor = getComputedStyle(probe).color;
      probe.remove();
      const bg = getComputedStyle(el).backgroundColor;
      const a = luminance(rgb(flameColor));
      const b = luminance(rgb(bg));
      return {
        ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
        bg,
        primary: flameColor,
      };
    });
    // 3:1 is the floor for non-text graphics; the neon edge must clear it.
    expect(ratio, `${game}: flame ${primary} on card ${bg}`).toBeGreaterThanOrEqual(3);
    if (shots) {
      mkdirSync(shots, { recursive: true });
      await card.screenshot({ path: `${shots}/room-card-${game}.png` });
    }
  });
