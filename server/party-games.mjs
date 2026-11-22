import { createHash } from "node:crypto";
import { onlineError as fail } from "./account-auth.mjs";

// Rules for the four party games: Hot Takes, Mind Meld, Who Said It? and Rank
// It. Pure functions, so every rule can be tested without a database.

export const partyGames = ["takes", "meld", "whosaid", "rank"];
export const MELD_MAX = 24;
export const LINE_MAX = 140;

/* ---- Answers ------------------------------------------------------------ */

const isPermutation = (value) => {
  if (typeof value !== "string" || !/^[0-3](,[0-3]){3}$/.test(value))
    return false;
  return new Set(value.split(",")).size === 4;
};
/** A valid answer for one of the party games, or null if it is not one. */
export function validatePartyAnswer(game, value) {
  if (game === "takes") {
    if (value?.type === "choice" && [0, 1, 2, 3].includes(value.value))
      return { type: "choice", value: value.value };
  } else if (game === "rank") {
    if (value?.type === "choice" && isPermutation(value.value))
      return { type: "choice", value: value.value };
  } else if (game === "meld" || game === "whosaid") {
    const max = game === "meld" ? MELD_MAX : LINE_MAX;
    const text = typeof value?.text === "string" ? value.text.trim() : "";
    if (value?.type === "done" && text.length >= 1 && text.length <= max)
      return { type: "done", text };
  }
  return null;
}

/* ---- Hot Takes ---------------------------------------------------------- */

export function takesOutcome(real) {
  const steps = [0, 1, 2, 3].map((value) => ({
    value,
    ids: real.filter((a) => a.answer.value === value).map((a) => a.profile_id),
  }));
  const agree = steps[0].ids.length + steps[1].ids.length;
  const disagree = steps[2].ids.length + steps[3].ids.length;
  return {
    steps,
    agree,
    disagree,
    // Some on each side of the line.
    split: agree > 0 && disagree > 0,
    // Everyone picked the very same step.
    unanimous: real.length >= 2 && steps.filter((s) => s.ids.length).length === 1,
  };
}

/* ---- Mind Meld ---------------------------------------------------------- */

/** "The Dogs!" and "dog" are the same word for a meld. */
export function normalizeWord(text) {
  let word = String(text)
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(a|an|the) /, "");
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss"))
    word = word.slice(0, -1);
  return word;
}
export function meldOutcome(real, playing) {
  const groups = [];
  for (const a of real) {
    const key = normalizeWord(a.answer.text);
    if (!key) continue;
    const group = groups.find((g) => g.key === key);
    if (group) group.ids.push(a.profile_id);
    else
      groups.push({ key, word: a.answer.text, ids: [a.profile_id] });
  }
  const melds = groups
    .filter((g) => g.ids.length >= 2)
    .sort((a, b) => b.ids.length - a.ids.length)
    .map(({ word, ids }) => ({ word, ids }));
  return {
    melds,
    matched: melds.length > 0,
    // Every player typed the same word.
    everyone: melds.length === 1 && melds[0].ids.length === playing,
  };
}

/* ---- Rank It ------------------------------------------------------------ */

const order = (value) => String(value).split(",").map(Number);
/** How far apart two rankings are: the sum of how many places each item moved. */
const footrule = (a, b) => {
  let total = 0;
  for (let item = 0; item < 4; item++) total += Math.abs(a.indexOf(item) - b.indexOf(item));
  return total;
};
const MOST_APART = 8;
const closeness = (distance) => Math.round(100 * (1 - distance / MOST_APART));

export function rankOutcome(real) {
  const rankings = real.map((a) => ({ id: a.profile_id, order: order(a.answer.value) }));
  // Borda count: first place earns three points, last earns none.
  const totals = [0, 0, 0, 0];
  for (const r of rankings) r.order.forEach((item, place) => (totals[item] += 3 - place));
  const consensus = [0, 1, 2, 3].sort((a, b) => totals[b] - totals[a] || a - b);
  const closest = rankings
    .map((r) => ({ id: r.id, match: closeness(footrule(r.order, consensus)) }))
    .sort((a, b) => b.match - a.match);
  let twins = null;
  for (let i = 0; i < rankings.length; i++)
    for (let j = i + 1; j < rankings.length; j++) {
      const match = closeness(footrule(rankings[i].order, rankings[j].order));
      if (!twins || match > twins.match)
        twins = { a: rankings[i].id, b: rankings[j].id, match };
    }
  return { consensus, totals, closest, twins };
}

/* ---- Who Said It? ------------------------------------------------------- */

/**
 * The lines in a fixed shuffled order that gives nothing away: sorted by a hash
 * of the room, the round and the writer, not by seat or by who answered first.
 */
export function lineOrder(room, answers) {
  return answers
    .filter((a) => a.answer.type !== "pass")
    .map((a) => ({
      id: a.profile_id,
      text: a.answer.text,
      key: createHash("sha256")
        .update(`${room.id ?? ""}:${room.round_number}:${a.profile_id}`)
        .digest("hex"),
    }))
    .sort((a, b) => (a.key < b.key ? -1 : 1))
    .map(({ id, text }, index) => ({ index, id, text }));
}
/** What a player is shown while guessing: the lines, with no writers. */
export function guessLines(room, answers, you) {
  const lines = lineOrder(room, answers);
  return {
    lines: lines.map(({ index, text }) => ({ index, text })),
    yourLine: lines.find((l) => l.id === you)?.index ?? null,
  };
}
/** A guess assigns a different other player to every line that is not yours. */
export function guessAnswer(input, room, answers, me) {
  if (input?.type === "pass") return { type: "pass" };
  const lines = lineOrder(room, answers);
  const others = lines.filter((l) => l.id !== me);
  const map = input?.type === "guess" ? input.map : null;
  if (!map || typeof map !== "object" || Array.isArray(map))
    throw fail("Match each line to the person you think wrote it.");
  const keys = Object.keys(map);
  const chosen = others.map((l) => map[String(l.index)]);
  if (
    keys.length !== others.length ||
    chosen.some((id) => typeof id !== "string") ||
    new Set(chosen).size !== chosen.length ||
    chosen.some((id) => !others.some((l) => l.id === id))
  )
    throw fail("Give every line a different writer.");
  return {
    type: "guess",
    map: Object.fromEntries(others.map((l) => [String(l.index), map[String(l.index)]])),
  };
}
export function whoSaidOutcome(room, answers) {
  const lines = lineOrder(room, answers);
  const writerOf = new Map(lines.map((l) => [String(l.index), l.id]));
  const guesses = answers.filter((a) => a.reflection?.type === "guess");
  const scores = guesses.map((a) => ({
    id: a.profile_id,
    right: Object.entries(a.reflection.map).filter(
      ([index, id]) => writerOf.get(index) === id,
    ).length,
    of: lines.length - 1,
  }));
  // How many of the people guessing spotted each writer's line.
  const caught = lines.map((line) => {
    const guessers = guesses.filter((a) => a.profile_id !== line.id);
    return {
      id: line.id,
      caught: guessers.filter(
        (a) => a.reflection.map[String(line.index)] === line.id,
      ).length,
      of: guessers.length,
    };
  });
  return {
    reveal: lines.map(({ index, id, text }) => ({ index, authorId: id, text })),
    scores,
    caught,
  };
}
