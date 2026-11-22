import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { mockRoom, signedOut } from "./helpers/mock-app";

const shots = process.env.AFTERHOURS_SHOTS;
const picture = async (page: Page, name: string, theme: string, width: number) => {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: `${shots}/${theme}-${name}-${width}.png`, fullPage: false });
};

/** Large surfaces that are pale and neutral (cream, off-white). In dark mode there must be none. */
async function lightSurfaces(page: Page, scope: string) {
  return page.evaluate((scopeSelector) => {
    const rgba = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const [lr, lg, lb] = [r, g, b].map((v) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return lr * 0.2126 + lg * 0.7152 + lb * 0.0722;
    };
    const roots = [...document.querySelectorAll<HTMLElement>(scopeSelector)];
    const found: string[] = [];
    for (const root of roots) {
      for (const el of [root, ...root.querySelectorAll<HTMLElement>("*")]) {
        const box = el.getBoundingClientRect();
        if (box.width * box.height < 3500 || box.width < 40 || box.height < 24) continue;
        if (el.closest("[data-allow-light], .printed-card, .online-prompt, .lounge-card, .flame, .playing-card, .collection-art, .question-preview, .scene-card, .card-scene, .studio-deck-art, img, svg, canvas, video")) continue;
        const style = getComputedStyle(el);
        if (style.visibility === "hidden" || style.display === "none") continue;
        const [r, g, b, a = 1] = rgba(style.backgroundColor);
        if (a < 0.5) continue;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const saturation = max === 0 ? 0 : (max - min) / max;
        if (lum([r, g, b]) > 0.3 && saturation < 0.22)
          found.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ").slice(0, 2).join(".")} ${style.backgroundColor} ${Math.round(box.width)}x${Math.round(box.height)}`);
      }
    }
    return found.slice(0, 8);
  }, scope);
}

type Case = {
  name: string;
  scope: string;
  run: (page: Page) => Promise<void>;
};
const dialogScope = "[data-slot='dialog-content'], [role='menu']";
const openFinder = async (page: Page) => {
  await mockRoom(page);
  await page.getByRole("button", { name: "Find players" }).click({ timeout: 30000 });
  await page.waitForTimeout(700);
};
const openPeople = async (page: Page) => {
  await mockRoom(page);
  await page.getByRole("button", { name: "Your people" }).click({ timeout: 30000 });
  await page.waitForTimeout(700);
};
/** The header buttons on a wide screen, the menu on a phone. */
const fromHeader = async (page: Page, name: string | RegExp) => {
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
    await page.getByRole("menuitem", { name }).click();
  } else await page.getByRole("button", { name }).first().click({ timeout: 30000 });
};
const landing = async (page: Page) => {
  await signedOut(page);
  await page.goto("/");
};
const cases: Case[] = [
  {
    name: "setup",
    scope: ".online-setup",
    run: async (page) => {
      await mockRoom(page, { game: "knowme" });
      await page.getByRole("button", { name: "Leave room" }).click({ timeout: 30000 });
      await expect(page.getByRole("heading", { name: "What are we playing?" })).toBeVisible();
    },
  },
  {
    name: "setup-custom",
    scope: ".online-setup",
    run: async (page) => {
      await mockRoom(page, { game: "knowme" });
      await page.getByRole("button", { name: "Leave room" }).click({ timeout: 30000 });
      await page.getByRole("button", { name: "Make it your own" }).click();
      await page.waitForTimeout(500);
    },
  },
  { name: "find-people", scope: dialogScope, run: openFinder },
  {
    name: "find-nudges",
    scope: dialogScope,
    run: async (page) => {
      await openFinder(page);
      await page.getByRole("tab", { name: /Nudges/ }).click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "find-blocked",
    scope: dialogScope,
    run: async (page) => {
      await openFinder(page);
      await page.getByRole("tab", { name: /Blocked/ }).click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "find-block-confirm",
    scope: dialogScope,
    run: async (page) => {
      await openFinder(page);
      await page.getByRole("button", { name: /^Block / }).first().click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "profile",
    scope: dialogScope,
    run: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: /Your online profile/ }).click({ timeout: 30000 });
      await page.waitForTimeout(600);
    },
  },
  { name: "people-regulars", scope: dialogScope, run: openPeople },
  {
    name: "people-preferences",
    scope: dialogScope,
    run: async (page) => {
      await openPeople(page);
      await page.getByRole("button", { name: "Play preferences" }).click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "people-plans",
    scope: dialogScope,
    run: async (page) => {
      await openPeople(page);
      await page.getByRole("button", { name: "Planned nights" }).click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "report-player",
    scope: dialogScope,
    run: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: "Report player" }).click({ timeout: 30000 });
      await page.waitForTimeout(500);
    },
  },
  {
    name: "chat",
    scope: ".chat-dock, [data-slot='dialog-content']",
    run: async (page) => {
      await mockRoom(page);
      await page.getByText("Chat & voice", { exact: true }).first().click({ timeout: 30000 });
      await page.waitForTimeout(600);
    },
  },
  {
    name: "landing-help",
    scope: dialogScope,
    run: async (page) => {
      await landing(page);
      await fromHeader(page, "How to play");
      await page.waitForTimeout(600);
    },
  },
  {
    name: "landing-shelf",
    scope: dialogScope,
    run: async (page) => {
      await landing(page);
      await fromHeader(page, /Your cards/);
      await page.waitForTimeout(600);
    },
  },
  {
    name: "landing-settings",
    scope: dialogScope,
    run: async (page) => {
      await landing(page);
      await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
      await page.getByRole("menuitem", { name: /Settings/ }).click();
      await page.waitForTimeout(600);
    },
  },
  {
    name: "landing-menu",
    scope: dialogScope,
    run: async (page) => {
      await landing(page);
      await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
      await page.waitForTimeout(400);
    },
  },
  {
    name: "people-daily",
    scope: dialogScope,
    run: async (page) => {
      await openPeople(page);
      await page.getByRole("button", { name: /Open Tonight/ }).click();
      await page.waitForTimeout(700);
    },
  },
  {
    name: "people-schedule",
    scope: dialogScope,
    run: async (page) => {
      await openPeople(page);
      await page.getByRole("button", { name: "Pick a night" }).click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "people-delete-account",
    scope: dialogScope,
    run: async (page) => {
      await openPeople(page);
      await page.getByRole("button", { name: "Play preferences" }).click();
      await page.locator("[data-slot='dialog-content'] .modal-scroll").evaluate((el) => (el.scrollTop = el.scrollHeight));
      await page.waitForTimeout(500);
    },
  },
  {
    name: "find-themed-select",
    scope: "[data-slot='dialog-content'], [role='listbox'], .themed-select-menu",
    run: async (page) => {
      await openFinder(page);
      await page.getByText("Change", { exact: true }).click();
      await page.locator(".themed-select-trigger").first().click();
      await page.waitForTimeout(500);
    },
  },
  {
    name: "report-picker",
    scope: dialogScope,
    run: async (page) => {
      await mockRoom(page, { game: "rather", members: 3, extra: { players: ["a", "b", "c"] } });
      await page.getByRole("button", { name: "Report player" }).click({ timeout: 30000 });
      await page.waitForTimeout(400);
    },
  },
  {
    name: "toast",
    scope: "[data-swipe-toast], .swipe-toast, [role='status']",
    run: async (page) => {
      await landing(page);
      await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
      await page.getByRole("menuitem", { name: /sound/i }).click();
      await page.waitForTimeout(700);
    },
  },
  {
    name: "last-call",
    scope: ".last-call-card, .online-room",
    run: async (page) => {
      await mockRoom(page, { game: "lastcall", members: 3, extra: { game: "lastcall", players: ["a", "b", "c"], prompt: { id: "lc", kind: "lastcall", text: "One thing that made you smile tonight." } } });
      await expect(page.locator(".last-call-card")).toBeVisible({ timeout: 30000 });
    },
  },
  {
    name: "last-call-reveal",
    scope: ".last-call-card, .online-room",
    run: async (page) => {
      await mockRoom(page, { game: "lastcall", members: 3, extra: { game: "lastcall", phase: "reveal", complete: true, players: ["a", "b", "c"], prompt: { id: "lc", kind: "lastcall", text: "One thing that made you smile tonight." }, choices: [{ id: "a", answer: { type: "done", text: "Tonight" } }, { id: "b", answer: { type: "pass" } }, { id: "c", answer: { type: "done", text: "The laughing" } }] } });
      await expect(page.locator(".last-call-reveal article").first()).toBeVisible({ timeout: 30000 });
    },
  },
  ...[2, 3].map((n) => ({
    name: `night-end-${n}`,
    scope: ".night-end, .online-room",
    run: async (page: Page) => {
      await mockRoom(page, { phase: "finished", members: n, extra: { phase: "finished", round: 8, rounds: 8, product: { version: 3, nightId: "n", preset: "custom", warmup: false, ready: [], recap: { rounds: 8, games: ["truth", "never"], matches: 2, together: 3, correct: 4, guesses: 6 }, rematchYours: false, rematchMode: "mix", rematchRoomId: null, followUp: false, moodProposal: null, moodNotice: null, storyRequest: null } } });
      await expect(page.locator(".night-end")).toBeVisible({ timeout: 30000 });
    },
  })),
  {
    name: "lounge-3",
    scope: ".online-room",
    run: async (page) => {
      await mockRoom(page, { phase: "waiting", members: 3, invite: "tok-123", extra: { capacity: 8 } });
      await expect(page.getByRole("heading", { name: "At the table" })).toBeVisible({ timeout: 30000 });
    },
  },
  ...["safety", "terms", "help"].map((p) => ({
    name: `public-${p}`,
    scope: ".public-info",
    run: async (page: Page) => {
      await page.goto(`/?page=${p}`);
      await expect(page.locator(".public-info")).toBeVisible({ timeout: 30000 });
    },
  })),
  {
    name: "invite-welcome",
    scope: ".account-screen",
    run: async (page) => {
      await signedOut(page);
      await page.goto("/?online=00000000-0000-4000-8000-000000000009&invite=tok-123");
      await page.waitForTimeout(1200);
    },
  },
  {
    name: "sign-in",
    scope: ".account-screen",
    run: async (page) => {
      await signedOut(page);
      await page.goto("/?online&deck=mix&intent=invite");
      await page.waitForTimeout(1200);
    },
  },
];

const widths = [1440, 390, 320];
for (const theme of ["dark", "light"])
  for (const width of widths)
    for (const c of cases)
      test(`${theme}: ${c.name} at ${width}px has no light surfaces in dark mode`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.addInitScript((t) => localStorage.setItem("afterhours-theme", t), theme);
        await c.run(page);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await picture(page, c.name, theme, width);
        if (theme === "dark") {
          const light = await lightSurfaces(page, c.scope);
          expect(light, `light surfaces in dark mode: ${light.join(" | ")}`).toEqual([]);
        }
      });

for (const theme of ["dark", "light"])
  test(`${theme}: the landing sample card keeps its answer options readable`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("afterhours-theme", t), theme);
    await landing(page);
    const label = page.locator(".sample-options label").first();
    await label.scrollIntoViewIfNeeded();
    const ratio = await label.evaluate((el) => {
      const rgb = (v: string) => (v.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
      const lum = ([r, g, b]: number[]) => {
        const f = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const style = getComputedStyle(el);
      const a = lum(rgb(style.color)), b = lum(rgb(style.backgroundColor));
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  });
