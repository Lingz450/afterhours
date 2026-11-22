// The cards for the four party games: Hot Takes, Mind Meld, Who Said It? and
// Rank It. The wording lives in ./cards/*.mjs; this turns each line into a card
// with a stable ID, so every account's played-card history stays valid.
import * as takes from "./cards/takes-cards.mjs";
import * as meld from "./cards/meld-cards.mjs";
import * as whosaid from "./cards/whosaid-cards.mjs";
import * as rank from "./cards/rank-cards.mjs";

// Hot Takes always uses the same four steps.
export const TAKES_SCALE = [
  "Strongly agree",
  "Lean agree",
  "Lean disagree",
  "Strongly disagree",
];
const HEATS = ["chill", "bold", "afterdark"];
const lines = (text) => text.trim().split("\n");
const build = (kind, pack, parse) =>
  HEATS.flatMap((heat) =>
    lines(pack[heat]).map((line, i) => ({
      id: `more-${kind}-${heat}-${String(i + 1).padStart(3, "0")}`,
      kind,
      heat,
      ...parse(line.split("|")),
    })),
  );

export const moreCards = [
  ...build("takes", takes, ([text, followUp]) => ({
    text,
    options: TAKES_SCALE,
    followUp,
  })),
  // Mind Meld and Who Said It? take typed answers, so they have no options.
  ...build("meld", meld, ([text, followUp]) => ({ text, options: [], followUp })),
  ...build("whosaid", whosaid, ([text, followUp]) => ({
    text,
    options: [],
    followUp,
  })),
  ...build("rank", rank, ([text, items, followUp]) => ({
    text,
    options: items.split("~"),
    followUp,
  })),
];
