// Builds the light theme from the dark stylesheets, so those files stay as they
// are and any new CSS gets a light version automatically.
//
// For every rule that sets a warm-neutral colour, a twin rule is added after it
// under `html[data-theme="light"]`:
//   - dark surfaces become white or near-white (the page itself is white),
//   - light text becomes dark ink, and the copper accent gets a deeper shade,
//   - translucent white borders and washes become translucent dark ones.
// Saturated colours (game and brand colours) are left alone. The game cards,
// their flames and the printed card art are skipped here and stay dark.

export const LIGHT_SCOPE = 'html[data-theme="light"]';

// Selectors that belong to the cards themselves. They keep their dark look and
// neon flame in light mode.
export const CARD_ZONES = [
  ".online-prompt",
  ".printed-card",
  ".printed-",
  ".flame",
  ".studio-deck-art",
  ".lounge-card",
  ".collection-art",
  ".deck-insignia",
  ".scene-",
  ".card-scene",
  ".question-preview",
  ".playing-card",
];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (x, points) => {
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    if (x <= points[i][0]) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return points.at(-1)[1];
};

// ---- colour maths (sRGB <-> OKLCH) ----
const toLinear = (c) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const toSrgb = (c) =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
export function rgbToOklch([r, g, b]) {
  const [lr, lg, lb] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}
export function oklchToRgb({ L, C, h }) {
  const A = C * Math.cos((h * Math.PI) / 180);
  const B = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((v) => Math.round(clamp(toSrgb(clamp(v, 0, 1)), 0, 1) * 255));
}

// ---- parsing ----
export function parseColor(text) {
  const hex = /^#([0-9a-f]{3,8})$/i.exec(text);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { rgb: [n(0), n(2), n(4)], a: h.length === 8 ? n(6) / 255 : 1 };
  }
  const fn =
    /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(
      text,
    );
  if (fn) {
    const a =
      fn[4] === undefined
        ? 1
        : fn[4].endsWith("%")
          ? parseFloat(fn[4]) / 100
          : parseFloat(fn[4]);
    return { rgb: [+fn[1], +fn[2], +fn[3]], a };
  }
  if (/^white$/i.test(text)) return { rgb: [255, 255, 255], a: 1 };
  return null;
}
const hex2 = (n) => n.toString(16).padStart(2, "0");
export function formatColor(rgb, a) {
  const base = `#${rgb.map(hex2).join("")}`;
  return a >= 0.999 ? base : `${base}${hex2(Math.round(clamp(a, 0, 1) * 255))}`;
}

// ---- the mapping ----
const isWhiteWash = ({ rgb, a }) => a < 0.999 && rgb.every((v) => v >= 248);
const INK = [40, 32, 26]; // warm near-black used for translucent washes
const isNeutral = (k, max = 0.06) => k.C <= max;
const isCopper = (k) => k.h >= 35 && k.h <= 85 && k.C > 0.045 && k.C <= 0.13;

const surface = (L) =>
  lerp(L, [
    [0, 0.965],
    [0.22, 0.965],
    [0.265, 1],
    [0.3, 0.99],
    [0.4, 0.955],
    [0.5, 0.9],
    [0.55, 0.87],
  ]);
const ink = (L) => Math.min(0.52, 0.22 + (0.94 - L) * 1.3);
const hairline = (L) => clamp(0.92 - (L - 0.3) * 0.4, 0.8, 0.93);

/** Light version of one colour, or null to leave it as it is. */
export function lightColor(color, use) {
  const parsed = parseColor(color.trim());
  if (!parsed) return null;
  const k = rgbToOklch(parsed.rgb);
  if (use === "bg") {
    if (isWhiteWash(parsed))
      return formatColor(INK, clamp(parsed.a * 0.85, 0, 1));
    if (!isNeutral(k) || k.L >= 0.55) return null;
    return formatColor(
      oklchToRgb({ L: surface(k.L), C: k.C * 0.35, h: k.h }),
      parsed.a,
    );
  }
  if (use === "text") {
    if (isCopper(k) && k.L > 0.7)
      return formatColor(oklchToRgb({ L: 0.5, C: 0.09, h: k.h }), parsed.a);
    if (isNeutral(k, 0.045) && k.L > 0.58)
      return formatColor(
        oklchToRgb({ L: ink(k.L), C: k.C * 0.6, h: k.h }),
        parsed.a,
      );
    return null;
  }
  if (use === "line") {
    if (isWhiteWash(parsed)) return formatColor(INK, clamp(parsed.a, 0, 1));
    if (isCopper(k) && k.L > 0.6)
      return formatColor(oklchToRgb({ L: 0.72, C: 0.08, h: k.h }), parsed.a);
    if (isNeutral(k) && k.L < 0.55)
      return formatColor(
        oklchToRgb({ L: hairline(k.L), C: k.C * 0.4, h: k.h }),
        parsed.a,
      );
    return null;
  }
  return null;
}

const COLOR = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b/g;
export function colorUse(prop) {
  const p = prop.toLowerCase();
  if (p.startsWith("--")) return null;
  if (
    /^(color|fill|stroke|caret-color|text-decoration-color|-webkit-text-fill-color)$/.test(
      p,
    )
  )
    return "text";
  if (/^background(-color|-image)?$/.test(p)) return "bg";
  if (/^(border|outline|column-rule)/.test(p)) return "line";
  return null;
}
// Anything inside var(...) is a reference, not a colour, so it is left alone.
// A private-use character marks where each one was set aside.
const MARK = String.fromCharCode(0xe000);
function maskVars(value) {
  const saved = [];
  let out = "";
  for (let i = 0; i < value.length; ) {
    if (value.startsWith("var(", i)) {
      let depth = 0;
      let j = i + 3;
      for (; j < value.length; j++) {
        if (value[j] === "(") depth++;
        else if (value[j] === ")" && --depth === 0) break;
      }
      saved.push(value.slice(i, j + 1));
      out += `${MARK}${saved.length - 1}${MARK}`;
      i = j + 1;
    } else out += value[i++];
  }
  const marked = new RegExp(`${MARK}([0-9]+)${MARK}`, "g");
  return {
    out,
    restore: (text) => text.replace(marked, (_, n) => saved[Number(n)]),
  };
}
// Some theme variables are used both as text and as a fill (the copper accent
// is a button fill and also a text colour). Each use gets its own light value:
// text and borders get a deeper shade on white, fills keep the original colour.
// These are exact choices; any other colour variable a stylesheet defines is
// worked out from its own value (see collectVars).
export const VAR_LIGHT = {
  "--lime": { text: "#8a552c", line: "#c89169" },
  "--lilac": { text: "#4b443d", line: "#d3cbc1" },
  "--orange": { text: "#b4421d" },
};
const COLOR_ONLY = /^(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))$/;

/** Colour variables the stylesheet defines, such as `--paper: #f1eee7`. */
export function collectVars(root) {
  const vars = new Map();
  root.walkDecls(/^--/, (decl) => {
    const value = decl.value.trim();
    if (COLOR_ONLY.test(value) && !vars.has(decl.prop)) vars.set(decl.prop, value);
  });
  return vars;
}

export function lightValue(prop, value, vars = new Map()) {
  const use = colorUse(prop);
  if (!use) return value;
  const { out, restore } = maskVars(value);
  const mapped = out.replace(COLOR, (c) => lightColor(c, use) ?? c);
  return restore(mapped).replace(/var\(\s*(--[a-z0-9-]+)\s*\)/gi, (all, name) => {
    const fixed = VAR_LIGHT[name]?.[use];
    if (fixed) return fixed;
    // Borders drawn with a variable are left alone: a dark outline on a cream
    // section stays dark, and only the listed exceptions above are changed.
    if (use === "line") return all;
    const original = vars.get(name);
    return (original && lightColor(original, use)) || all;
  });
}

const inZone = (selector) => CARD_ZONES.some((z) => selector.includes(z));
export function lightSelector(selector) {
  const s = selector.trim();
  if (/^(:root|html)(?![-\w])/.test(s))
    return s.replace(/^(:root|html)/, LIGHT_SCOPE);
  return `${LIGHT_SCOPE} ${s}`;
}

export default function lightTheme() {
  return {
    postcssPlugin: "afterhours-light-theme",
    Once(root, { Rule, Declaration }) {
      const vars = collectVars(root);
      const twins = [];
      root.walkRules((rule) => {
        if (
          rule.parent?.type === "atrule" &&
          /keyframes$/i.test(rule.parent.name)
        )
          return;
        if (rule.selectors.some((s) => s.includes("data-theme"))) return;
        if (rule.selectors.every(inZone)) return;
        const changes = [];
        rule.each((node) => {
          if (node.type !== "decl") return;
          const next = lightValue(node.prop, node.value, vars);
          if (next !== node.value)
            changes.push([node.prop, next, node.important]);
        });
        if (!changes.length) return;
        twins.push([
          rule,
          rule.selectors
            .filter((s) => !inZone(s))
            .map(lightSelector)
            .join(",\n"),
          changes,
        ]);
      });
      for (const [rule, selector, changes] of twins) {
        const twin = new Rule({ selector });
        for (const [prop, value, important] of changes)
          twin.append(
            new Declaration({ prop, value, important: Boolean(important) }),
          );
        rule.after(twin);
      }
    },
  };
}
lightTheme.postcss = true;
