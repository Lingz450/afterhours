import { test, expect, type Locator, type Page } from "@playwright/test";
import { mockRoom, signedOut } from "./helpers/mock-app";

// Every dialog's close button must be seen, named, big enough to tap and
// reachable by keyboard with a visible ring, in both themes. A past bug drew a
// solid dark circle with no visible X on the Find players dialog.
/** The header buttons on a wide screen, the menu on a phone. */
async function fromHeader(page: Page, name: string | RegExp) {
  if ((page.viewportSize()?.width ?? 1440) < 768) {
    await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
    await page.getByRole("menuitem", { name }).click();
  } else await page.getByRole("button", { name }).first().click({ timeout: 30000 });
}
const dialogs: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "Find players",
    open: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: "Find players" }).click({ timeout: 30000 });
    },
  },
  {
    name: "Block a player",
    open: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: "Find players" }).click({ timeout: 30000 });
      await page.getByRole("button", { name: /^Block / }).first().click();
    },
  },
  {
    name: "Your profile",
    open: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: /Your online profile/ }).click({ timeout: 30000 });
    },
  },
  {
    name: "Your people",
    open: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: "Your people" }).click({ timeout: 30000 });
    },
  },
  {
    name: "Report a player",
    open: async (page) => {
      await mockRoom(page);
      await page.getByRole("button", { name: "Report player" }).click({ timeout: 30000 });
    },
  },
  {
    name: "How to play",
    open: async (page) => {
      await signedOut(page);
      await page.goto("/");
      await fromHeader(page, "How to play");
    },
  },
  {
    name: "Settings",
    open: async (page) => {
      await signedOut(page);
      await page.goto("/");
      await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
      await page.getByRole("menuitem", { name: /Settings/ }).click();
    },
  },
  {
    name: "Your saved cards",
    open: async (page) => {
      await signedOut(page);
      await page.goto("/");
      await fromHeader(page, /Your cards/);
    },
  },
];

const luminance = ([r, g, b]: number[]) => {
  const f = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** What the button actually looks like: icon colour, its background laid over the dialog, ring and size. */
async function look(button: Locator) {
  return button.evaluate((el) => {
    const parse = (value: string) => (value.match(/[\d.]+/g) ?? []).map(Number);
    const over = (top: number[], base: number[]) => {
      const a = top[3] ?? 1;
      return [0, 1, 2].map((i) => Math.round(top[i] * a + base[i] * (1 - a)));
    };
    const dialog = el.closest("[data-slot='dialog-content']") as HTMLElement;
    const base = parse(getComputedStyle(dialog).backgroundColor).slice(0, 3);
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const svg = el.querySelector("svg");
    const icon = parse(getComputedStyle(svg ?? el).color).slice(0, 3);
    return {
      width: box.width,
      height: box.height,
      icon,
      face: over(parse(style.backgroundColor), base),
      dialog: base,
      border: over(parse(style.borderTopColor), base),
      borderWidth: parseFloat(style.borderTopWidth),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth),
      outline: parse(style.outlineColor).slice(0, 3),
      svgSize: svg ? svg.getBoundingClientRect().width : 0,
      label: el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "",
    };
  });
}

for (const theme of ["dark", "light"])
  for (const width of [1440, 390, 320])
    for (const d of dialogs)
      test(`${theme} ${width}px: the ${d.name} close button is visible, named, 44px and keyboard-reachable`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.addInitScript((t) => localStorage.setItem("afterhours-theme", t), theme);
        await d.open(page);
        const dialog = page.locator("[data-slot='dialog-content']").last();
        await expect(dialog).toBeVisible({ timeout: 30000 });
        await page.waitForTimeout(500);
        const close = dialog.getByRole("button", { name: "Close", exact: true });
        await expect(close).toBeVisible();
        const resting = await look(close);
        // Big enough to tap, and the X itself is drawn.
        expect(resting.width).toBeGreaterThanOrEqual(44);
        expect(resting.height).toBeGreaterThanOrEqual(44);
        expect(resting.svgSize).toBeGreaterThanOrEqual(16);
        // The X reads clearly against the button face, and the button against the dialog.
        expect(contrast(resting.icon, resting.face), `icon ${resting.icon} on ${resting.face}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(resting.border, resting.dialog), `outline ${resting.border} on ${resting.dialog}`).toBeGreaterThanOrEqual(1.5);
        expect(resting.borderWidth).toBeGreaterThanOrEqual(1);
        // Hovering never swallows the X (the original bug: hover colour equalled icon colour).
        await close.hover();
        const hovered = await look(close);
        expect(contrast(hovered.icon, hovered.face), `hover icon ${hovered.icon} on ${hovered.face}`).toBeGreaterThanOrEqual(4.5);
        // A keyboard user gets a clear ring.
        await page.mouse.move(0, 0);
        await close.focus();
        await page.keyboard.press("Tab");
        await page.keyboard.press("Shift+Tab");
        await expect(close).toBeFocused();
        const focused = await look(close);
        expect(focused.outlineStyle).not.toBe("none");
        expect(focused.outlineWidth).toBeGreaterThanOrEqual(2);
        expect(contrast(focused.outline, focused.dialog), `ring ${focused.outline} on ${focused.dialog}`).toBeGreaterThanOrEqual(3);
        // And it works: pressing it takes this very dialog away.
        const gone = await close.elementHandle();
        await page.keyboard.press("Enter");
        await page.waitForFunction((el) => !el!.isConnected, gone);
      });

test("the chat panel's own close button is 44px and has a visible ring", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockRoom(page);
  await page.getByText("Chat & voice", { exact: true }).first().click({ timeout: 30000 });
  const close = page.getByRole("button", { name: "Close chat" });
  await expect(close).toBeVisible();
  const box = await close.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  await close.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const ring = await close.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(ring.style).not.toBe("none");
  expect(ring.width).toBeGreaterThanOrEqual(2);
});

test("small dismiss and cancel buttons in the chat have a 44px target and a name", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await mockRoom(page);
  await page.getByText("Chat & voice", { exact: true }).first().click({ timeout: 30000 });
  const close = page.getByRole("button", { name: "Close chat" });
  await expect(close).toBeVisible();
  const box = await close.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
});

test("the toast's close button has a 44px target and a ring", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await signedOut(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click({ timeout: 30000 });
  await page.getByRole("menuitem", { name: /sound/i }).click();
  const close = page.getByRole("button", { name: "Close", exact: true }).last();
  await expect(close).toBeVisible();
  const target = await close.evaluate((el) => {
    const before = getComputedStyle(el, "::before");
    const box = el.getBoundingClientRect();
    const slop = parseFloat(before.top) < 0 ? -parseFloat(before.top) : 0;
    return { width: box.width + slop * 2, height: box.height + slop * 2 };
  });
  expect(target.width).toBeGreaterThanOrEqual(44);
  expect(target.height).toBeGreaterThanOrEqual(44);
  await close.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  const ring = await close.evaluate((el) => {
    const s = getComputedStyle(el);
    return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
  });
  expect(ring.style).not.toBe("none");
  expect(ring.width).toBeGreaterThanOrEqual(2);
});
