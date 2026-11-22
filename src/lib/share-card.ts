import { games, type GameId, type Heat } from "../data/prompts";
import { flamePalettes, flameWisps } from "../data/flame-art";
import { fillStem } from "./both-sides";
import type { OnlineState } from "./use-online-room";

/**
 * Shareable card image. Everything is drawn locally on a canvas: the card, its
 * options and the game's neon flame. The picture holds only what is printed on
 * the card. It never includes names, answers, chat, room links or invitations.
 */

export interface ShareCardSpec {
  game: GameId;
  heat: Heat;
  text: string;
  options?: string[];
}

const SHAREABLE: GameId[] = [
  "truth",
  "never",
  "likely",
  "rather",
  "knowme",
  "together",
  "bothsides",
  "takes",
  "meld",
  "whosaid",
  "rank",
];

/**
 * The card on the table as a shareable picture. Players' own writing (Two
 * Truths and a Lie), names and answers are never part of it.
 */
export function shareSpecFromRoom(state: OnlineState): ShareCardSpec | null {
  const game = state.game as GameId;
  if (!state.prompt?.text || !SHAREABLE.includes(game)) return null;
  if (state.phase === "waiting" || state.phase === "closed") return null;
  return {
    game,
    heat: state.heat,
    text: game === "rather" ? "Would you rather…" : state.prompt.text,
    options: state.prompt.options,
  };
}

export const SHARE_WIDTH = 1080;
export const SHARE_HEIGHT = 1350;
const CARD = { x: 90, y: 75, w: 900, h: 1200, r: 52 };
const SCALE = CARD.w / 300; // the flame art is drawn on a 300 x 400 card
const PAD = 70;
const BACKDROP = "#141110";
const FONT = '"Manrope Variable", "Manrope", system-ui, sans-serif';

// Printed-card colours, matching the decks on the landing page.
const INK: Record<GameId, { bg: string; fg: string }> = {
  truth: { bg: "#ec9a77", fg: "#3b261e" },
  never: { bg: "#bdb0ce", fg: "#34293e" },
  likely: { bg: "#d6d5b8", fg: "#424731" },
  rather: { bg: "#593038", fg: "#f1c4a2" },
  lies: { bg: "#ead4ac", fg: "#3c3020" },
  knowme: { bg: "#b6d8d9", fg: "#203d46" },
  together: { bg: "#e1bcb1", fg: "#4b302d" },
  bothsides: { bg: "#b9d1ae", fg: "#25392a" },
  takes: { bg: "#e0674f", fg: "#fff1ea" },
  meld: { bg: "#aebcf2", fg: "#222c5a" },
  whosaid: { bg: "#d9a8e0", fg: "#3d2145" },
  rank: { bg: "#a9dcc8", fg: "#173f33" },
};
// Dash rhythm of the travelling light, as on screen (fractions of the edge).
const RUNNER: Record<string, number[]> = {
  never: [8, 17],
  likely: [3, 7, 15, 25],
  rather: [24, 26],
};
// Where each wisp sits on the card, as on screen: viewBox and element box.
const WISP_BOX = [
  { vb: [0, 220, 48, 110], box: [1, 216, 22, 80] },
  { vb: [252, 30, 48, 140], box: [277, 60, 22, 80] },
  { vb: [50, 355, 130, 50], box: [48, 377, 90, 22] },
  { vb: [105, 0, 145, 50], box: [162, 1, 90, 22] },
] as const;

/** The words that appear on the card. Both Sides cards are read about "you". */
export function shareCardText(spec: ShareCardSpec) {
  const clean = (value: string) => value.replace(/\s+/g, " ").trim();
  return {
    text: clean(
      spec.game === "bothsides" ? fillStem(spec.text, "you") : spec.text,
    ),
    options: (spec.options ?? []).map(clean).filter(Boolean).slice(0, 4),
  };
}

export type Measure = (text: string, size: number) => number;

/** Greedy word wrap. A single word wider than the line is split by letter. */
export function wrapLines(
  measure: (text: string) => number,
  text: string,
  maxWidth: number,
) {
  const lines: string[] = [];
  let line = "";
  const push = () => {
    if (line) lines.push(line);
    line = "";
  };
  for (const word of text.split(" ").filter(Boolean)) {
    const attempt = line ? `${line} ${word}` : word;
    if (measure(attempt) <= maxWidth) {
      line = attempt;
      continue;
    }
    push();
    if (measure(word) <= maxWidth) {
      line = word;
      continue;
    }
    for (const char of word) {
      if (line && measure(line + char) > maxWidth) push();
      line += char;
    }
  }
  push();
  return lines;
}

/** The largest type size, from max down to min, that fits the box. */
export function fitText(
  measure: Measure,
  text: string,
  box: { width: number; height: number },
  size: { max: number; min: number; lineHeight: number },
) {
  for (let px = size.max; px >= size.min; px -= 2) {
    const lines = wrapLines((s) => measure(s, px), text, box.width);
    if (lines.length * px * size.lineHeight <= box.height)
      return { size: px, lines, truncated: false };
  }
  const px = size.min;
  const lines = wrapLines((s) => measure(s, px), text, box.width);
  const room = Math.max(1, Math.floor(box.height / (px * size.lineHeight)));
  if (lines.length <= room) return { size: px, lines, truncated: false };
  const kept = lines.slice(0, room);
  kept[room - 1] = `${kept[room - 1].replace(/[\s.,;:!?-]+$/, "")}…`;
  return { size: px, lines: kept, truncated: true };
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFlame(
  ctx: CanvasRenderingContext2D,
  game: GameId,
  primary: string,
  secondary: string,
) {
  ctx.save();
  ctx.translate(CARD.x, CARD.y);
  // Edge, in the 300 x 400 space of the on-screen frame.
  ctx.save();
  ctx.scale(SCALE, SCALE);
  const edge = () => roundedRect(ctx, 3, 3, 294, 394, 17);
  const gradient = ctx.createLinearGradient(0, 400, 300, 0);
  gradient.addColorStop(0, primary);
  gradient.addColorStop(0.5, secondary);
  gradient.addColorStop(1, primary);
  // Wide soft halo.
  ctx.shadowColor = primary;
  ctx.shadowBlur = 40;
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = primary;
  ctx.lineWidth = 3.2;
  edge();
  ctx.stroke();
  // Thin steady line.
  ctx.shadowBlur = 14;
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 0.9;
  edge();
  ctx.stroke();
  // The travelling light, frozen mid-run.
  const perimeter = 1350;
  const dashes = (RUNNER[game] ?? [16, 34]).map((d) => (d / 100) * perimeter);
  ctx.setLineDash(dashes);
  ctx.lineDashOffset = -perimeter * 0.12;
  ctx.shadowBlur = 26;
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.strokeStyle = gradient;
  edge();
  ctx.stroke();
  ctx.setLineDash([]);
  // Embers.
  ctx.shadowBlur = 20;
  for (const [x, y, r, color] of [
    [12, 156, 2.4, secondary],
    [288, 268, 2, primary],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Wisps, drawn at the on-screen positions and a little larger so the glow
  // reads in a picture that is viewed small.
  const paths = flameWisps[game in flameWisps ? (game as keyof typeof flameWisps) : "rather"];
  paths.forEach((d, i) => {
    const { vb, box } = WISP_BOX[i];
    const fit = Math.min(box[2] / vb[2], box[3] / vb[3]);
    const grow = 1.9;
    const s = fit * grow * SCALE;
    const cx = (box[0] + box[2] / 2) * SCALE;
    const cy = (box[1] + box[3] / 2) * SCALE;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-(vb[0] + vb[2] / 2), -(vb[1] + vb[3] / 2));
    const path = new Path2D(d);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = primary;
    ctx.shadowBlur = 22;
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = primary;
    ctx.lineWidth = 9 / s;
    ctx.stroke(path);
    ctx.shadowBlur = 8;
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 3.4 / s;
    ctx.stroke(path);
    ctx.restore();
  });
  ctx.restore();
}

async function loadFonts() {
  const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
  if (!fonts?.load) return;
  await Promise.all(
    ["600", "700", "800"].map((w) =>
      fonts.load(`${w} 40px "Manrope Variable"`).catch(() => []),
    ),
  );
}

function draw(ctx: CanvasRenderingContext2D, spec: ShareCardSpec) {
  const game = spec.game;
  const { bg, fg } = INK[game];
  const [primary, secondary] = flamePalettes[game];
  const { text, options } = shareCardText(spec);
  const name = games.find((g) => g.id === game)?.name ?? "Afterhours";
  const font = (weight: number, size: number) =>
    `${weight} ${size}px ${FONT}`;
  const measure: Measure = (value, size) => {
    ctx.font = font(700, size);
    return ctx.measureText(value).width;
  };
  const tracked = (value: string, x: number, y: number, spacing: number) => {
    const target = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    if ("letterSpacing" in target) {
      target.letterSpacing = `${spacing}px`;
      ctx.fillText(value, x, y);
      target.letterSpacing = "0px";
    } else ctx.fillText(value, x, y);
  };

  // Backdrop with a faint glow behind the card.
  ctx.fillStyle = BACKDROP;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);
  const glow = ctx.createRadialGradient(540, 675, 200, 540, 675, 760);
  glow.addColorStop(0, `${primary}30`);
  glow.addColorStop(1, `${primary}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SHARE_WIDTH, SHARE_HEIGHT);

  // Card, with a halo of the game's light around it.
  ctx.save();
  ctx.shadowColor = primary;
  ctx.shadowBlur = 70;
  ctx.fillStyle = bg;
  roundedRect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = bg;
  roundedRect(ctx, CARD.x, CARD.y, CARD.w, CARD.h, CARD.r);
  ctx.fill();
  ctx.strokeStyle = "#ffffff36";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Printed content.
  const left = CARD.x + PAD;
  const width = CARD.w - PAD * 2;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = fg;
  ctx.font = font(800, 40);
  ctx.fillText("afterhours.", left, CARD.y + 120);
  ctx.textAlign = "right";
  ctx.font = font(700, 30);
  ctx.globalAlpha = 0.75;
  ctx.fillText("18+", CARD.x + CARD.w - PAD, CARD.y + 118);
  ctx.textAlign = "left";
  ctx.font = font(700, 26);
  ctx.globalAlpha = 0.7;
  tracked(name.toUpperCase(), left, CARD.y + 218, 4);
  ctx.globalAlpha = 1;

  // Options are laid out first so the question can use the space above them.
  const bottom = CARD.y + CARD.h - PAD - 50;
  const optionFont = options.length > 2 ? 34 : 38;
  const pills = options.map((option, i) => {
    const fitted = fitText(
      measure,
      option,
      { width: width - 128, height: 2 * optionFont * 1.3 },
      { max: optionFont, min: 26, lineHeight: 1.3 },
    );
    return {
      letter: String.fromCharCode(65 + i),
      ...fitted,
      height: Math.max(96, fitted.lines.length * fitted.size * 1.3 + 44),
    };
  });
  const gap = 18;
  const pillsHeight = pills.reduce((sum, p) => sum + p.height, 0) + gap * Math.max(0, pills.length - 1);
  const pillsTop = pills.length ? bottom - pillsHeight : bottom;

  // Question.
  const questionTop = CARD.y + 262;
  const questionBottom = pills.length ? pillsTop - 36 : bottom - 20;
  const question = fitText(
    measure,
    text,
    { width, height: questionBottom - questionTop },
    { max: pills.length ? 66 : 92, min: 40, lineHeight: 1.18 },
  );
  ctx.fillStyle = fg;
  ctx.font = font(700, question.size);
  const block = question.lines.length * question.size * 1.18;
  // With few or no options the question sits in the middle of the free space.
  const startY =
    pills.length > 2
      ? questionTop
      : questionTop + Math.max(0, (questionBottom - questionTop - block) / 2);
  question.lines.forEach((line, i) =>
    ctx.fillText(line, left, startY + question.size * (1.18 * i + 0.95)),
  );

  // Options.
  let y = pillsTop;
  for (const pill of pills) {
    ctx.fillStyle = `${fg}14`;
    roundedRect(ctx, left, y, width, pill.height, 30);
    ctx.fill();
    ctx.strokeStyle = `${fg}4d`;
    ctx.lineWidth = 2;
    ctx.stroke();
    const cy = y + pill.height / 2;
    ctx.strokeStyle = `${fg}80`;
    ctx.beginPath();
    ctx.arc(left + 56, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = font(700, 26);
    ctx.textAlign = "center";
    ctx.fillText(pill.letter, left + 56, cy + 9);
    ctx.textAlign = "left";
    ctx.font = font(600, pill.size);
    const textHeight = pill.lines.length * pill.size * 1.3;
    pill.lines.forEach((line, i) =>
      ctx.fillText(
        line,
        left + 104,
        cy - textHeight / 2 + pill.size * (1.3 * i + 1.0),
      ),
    );
    y += pill.height + gap;
  }

  // Footer.
  ctx.fillStyle = fg;
  ctx.globalAlpha = 0.8;
  ctx.font = font(700, 28);
  ctx.fillText("afterhours.casa", left, CARD.y + CARD.h - PAD + 8);
  ctx.textAlign = "right";
  ctx.globalAlpha = 0.6;
  ctx.font = font(600, 24);
  ctx.fillText("Your story. Your call.", CARD.x + CARD.w - PAD, CARD.y + CARD.h - PAD + 8);
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;

  // The flame goes on last so its light sits over the card edge.
  drawFlame(ctx, game, primary, secondary);
}

export async function renderShareCard(spec: ShareCardSpec): Promise<Blob> {
  await loadFonts();
  const canvas = document.createElement("canvas");
  canvas.width = SHARE_WIDTH;
  canvas.height = SHARE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw the card image.");
  draw(ctx, spec);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The card image could not be made.")),
      "image/png",
    ),
  );
}

export type ShareOutcome = "shared" | "saved" | "cancelled";

/**
 * Opens the phone's share sheet with the picture when the browser can share
 * files; otherwise saves the PNG. Nothing is uploaded anywhere.
 */
export async function shareCardImage(
  spec: ShareCardSpec,
  prepared?: Blob | null,
): Promise<ShareOutcome> {
  const blob = prepared ?? (await renderShareCard(spec));
  const file = new File([blob], `afterhours-${spec.game}.png`, {
    type: "image/png",
  });
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({
        files: [file],
        title: "Afterhours",
        text: "A card from Afterhours. afterhours.casa",
      });
      return "shared";
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") return "cancelled";
      // Any other share failure falls through to saving the picture.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return "saved";
}
