import { test, expect } from "@playwright/test";
import postcss from "postcss";
import lightTheme, {
  CARD_ZONES,
  lightColor,
  lightValue,
  parseColor,
  rgbToOklch,
} from "../tools/postcss-light-theme.mjs";

const luminance = (hex: string) => {
  const c = parseColor(hex)!;
  const [r, g, b] = c.rgb.map((v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const transform = async (css: string) =>
  (await postcss([lightTheme()]).process(css, { from: undefined })).css;

test("dark page and panel colours become white and near-white, and wells a soft grey", () => {
  for (const dark of ["#252322", "#2e2b29", "#211e1c", "#342f2b"]) {
    const light = lightColor(dark, "bg")!;
    expect(luminance(light), `${dark} -> ${light}`).toBeGreaterThan(0.93);
  }
  // Darker-than-page wells are a touch greyer than the page, never darker than a hairline.
  const well = lightColor("#181616", "bg")!;
  expect(luminance(well)).toBeGreaterThan(0.85);
  expect(luminance(well)).toBeLessThan(0.95);
});

test("every light text colour on the dark theme turns into text that is readable on white", () => {
  // Warm neutrals from near-white down to the faintest muted greys the app uses.
  for (let l = 0.6; l <= 0.97; l += 0.01) {
    const source = "#" + [0, 1, 2].map((i) => Math.round(255 * Math.min(1, l * (1.01 - i * 0.02))).toString(16).padStart(2, "0")).join("");
    const mapped = lightColor(source, "text");
    if (!mapped) continue;
    expect(contrast(mapped, "#ffffff"), `${source} -> ${mapped}`).toBeGreaterThanOrEqual(4.5);
    // And it is also readable on the soft panel colour used for cards.
    expect(contrast(mapped, "#f6f4f0"), `${source} -> ${mapped} on panel`).toBeGreaterThanOrEqual(4.2);
  }
  // Real values from the stylesheets.
  for (const real of ["#f1eee7", "#bcae9f", "#b5afaa", "#88827d", "#d7c9bc", "#c9b9ab", "#a89a8c"]) {
    const mapped = lightColor(real, "text")!;
    expect(mapped, real).toBeTruthy();
    expect(contrast(mapped, "#ffffff"), `${real} -> ${mapped}`).toBeGreaterThanOrEqual(4.5);
  }
});

test("the copper accent is deeper as text and borders, and unchanged as a fill", () => {
  const text = lightColor("#e6b99a", "text")!;
  expect(contrast(text, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  expect(lightColor("#e6b99a", "bg")).toBeNull();
  expect(lightColor("#e6b99a", "line")).not.toBeNull();
  expect(lightValue("background", "var(--lime)")).toBe("var(--lime)");
  expect(contrast(lightValue("color", "var(--lime)"), "#ffffff")).toBeGreaterThanOrEqual(4.5);
});

test("translucent white washes become translucent dark ones, and brand colours stay", () => {
  expect(lightColor("#ffffff18", "line")).toMatch(/^#28201a/);
  expect(lightColor("#ffffff0a", "bg")).toMatch(/^#28201a/);
  for (const brand of ["#f48b6d", "#91c9d1", "#b287ff", "#d4e895", "#ff70aa"]) {
    expect(lightColor(brand, "text"), brand).toBeNull();
    expect(lightColor(brand, "bg"), brand).toBeNull();
  }
  expect(rgbToOklch([255, 255, 255]).L).toBeGreaterThan(0.99);
});

test("variable references are never rewritten, so 'white' inside a name is safe", () => {
  expect(lightValue("color", "var(--color-white)")).toBe("var(--color-white)");
  expect(lightValue("color", "var(--x, #f1eee7)")).toBe("var(--x, #f1eee7)");
  expect(lightValue("background", "linear-gradient(180deg, #ffffff08, #252322 60%), var(--a)")).toMatch(
    /^linear-gradient\(180deg, #28201a07, #[0-9a-f]{6} 60%\), var\(--a\)$/,
  );
});

test("colour variables defined in a stylesheet are mapped by how they are used", async () => {
  const css = await transform(`
    .landing-site { --night: #181616; --paper: #f1eee7; background: var(--night); color: var(--paper); }
    .tile { background: var(--paper); color: var(--night); border: 2px solid var(--night); }`);
  expect(css).toMatch(/html\[data-theme="light"\] \.landing-site\s*\{[^}]*background:\s*#f\w{5}[^}]*color:\s*#1\w{5}/);
  // The paper section stays paper, its dark text stays dark and its dark border stays dark.
  expect(css).not.toMatch(/html\[data-theme="light"\] \.tile/);
});

test("each changed rule gets a light twin right after it, inside the same media query", async () => {
  const css = await transform(`
    .panel { background: #211e1c; color: #f1eee7; padding: 8px; }
    @media (max-width: 600px) { .panel { border: 1px solid #ffffff18; } }
    :root { --a: 1; color: #f3f0e9; background: #252322; }
    body { background: #252322; }
    html { color: #f1eee7; }`);
  expect(css).toContain('html[data-theme="light"] .panel');
  // Only the colour declarations are repeated.
  expect(css).not.toMatch(/html\[data-theme="light"\] \.panel\s*\{[^}]*padding/);
  expect(css).toMatch(/@media \(max-width: 600px\)\s*\{[^@]*\.panel[^@]*html\[data-theme="light"\] \.panel/s);
  expect(css).toMatch(/html\[data-theme="light"\]\s*\{[^}]*color/);
  expect(css).toContain('html[data-theme="light"] body');
});

test("game cards, their flames and printed art are left dark, and keyframes are untouched", async () => {
  const zones = CARD_ZONES.map((z) => `${z}-x { background: #211e1c; color: #f1eee7; }`).join("\n");
  const css = await transform(`${zones}
    .online-prompt h1 { color: #ffdcc2; }
    @keyframes pulse { from { color: #f1eee7; } to { color: #252322; } }
    .pill, .online-prompt-extra { background: #211e1c; }`);
  expect(css).not.toMatch(/html\[data-theme="light"\] \.(online-prompt|printed|flame|lounge-card|studio-deck-art)/);
  expect(css).not.toMatch(/html\[data-theme="light"\] (from|to)/);
  // A list that mixes a card selector and a normal one only twins the normal one.
  expect(css).toMatch(/html\[data-theme="light"\] \.pill\s*\{/);
  expect(css).not.toMatch(/html\[data-theme="light"\] \.online-prompt-extra/);
});

test("running the plugin on a light-only stylesheet adds nothing", async () => {
  const input = ".card { background: #faf8f2; color: #302c28; border: 1px solid #dedad2; }";
  expect(await transform(input)).toBe(input);
});
