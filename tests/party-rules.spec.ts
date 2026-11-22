import { test, expect } from "@playwright/test";
import { moreCards, TAKES_SCALE } from "../server/more-games-cards.mjs";
import {
  clientKnowsBothSides,
  clientKnowsPartyGames,
  connectionGames,
  allGames,
  hasPartyGames,
} from "../server/connection-games.mjs";
import {
  guessAnswer,
  guessLines,
  lineOrder,
  meldOutcome,
  normalizeWord,
  rankOutcome,
  takesOutcome,
  validatePartyAnswer,
  whoSaidOutcome,
} from "../server/party-games.mjs";
import { projectChoices, validateOnlineAnswer } from "../server/online-api.mjs";
import { validateRoomConfig } from "../server/create-account-room.mjs";
import { gamesFor, partyReady, sizeProblem } from "../server/room-rules.mjs";

// Hot Takes, Mind Meld, Who Said It? and Rank It: the cards, the answers, and
// what every player sees, tested without a database.
const ids = ["a", "b", "c", "d", "e"];
const table = (n: number) => ids.slice(0, n).map((id) => ({ id, joined_round: 0 }));
const room = (game: string, extra: Record<string, unknown> = {}) => ({
  id: "room-1",
  status: "playing",
  round_number: 2,
  turn_index: 0,
  current_game: game,
  current_card: { options: game === "takes" ? TAKES_SCALE : game === "rank" ? ["w", "x", "y", "z"] : [] },
  ...extra,
});
const choice = (id: string, value: unknown, reflection?: unknown) => ({
  profile_id: id,
  answer: { type: "choice", value },
  ...(reflection ? { reflection } : {}),
});
const said = (id: string, text: string, reflection?: unknown) => ({
  profile_id: id,
  answer: { type: "done", text },
  ...(reflection ? { reflection } : {}),
});
const pass = (id: string) => ({ profile_id: id, answer: { type: "pass" } });

test("the four party games join the roster, with 304 stable, distinct cards", () => {
  for (const game of ["takes", "meld", "whosaid", "rank"]) {
    expect(connectionGames).toContain(game);
    expect(allGames).toContain(game);
  }
  expect(allGames).toHaveLength(12);
  expect(moreCards).toHaveLength(304);
  expect(new Set(moreCards.map((c) => c.id)).size).toBe(304);
  expect(new Set(moreCards.map((c) => c.text)).size).toBe(304);
  for (const kind of ["takes", "meld", "whosaid", "rank"])
    for (const [heat, count] of [["chill", 34], ["bold", 22], ["afterdark", 20]] as const)
      expect(moreCards.filter((c) => c.kind === kind && c.heat === heat), `${kind} ${heat}`).toHaveLength(count);
});
test("every party card is short, readable and clean of the characters the card format uses", () => {
  for (const card of moreCards) {
    const where = `${card.id}: ${card.text}`;
    expect(card.text.trim(), where).toBe(card.text);
    expect(card.text.length, where).toBeGreaterThan(8);
    expect(card.text.length, where).toBeLessThanOrEqual(110);
    expect(card.followUp.length, where).toBeGreaterThan(8);
    expect(card.followUp.length, where).toBeLessThanOrEqual(110);
    for (const part of [card.text, card.followUp, ...card.options])
      expect(/[|~`]|\$\{/.test(part), where).toBe(false);
    if (card.kind === "takes") expect(card.options).toEqual(TAKES_SCALE);
    if (card.kind === "rank") {
      expect(card.options, where).toHaveLength(4);
      expect(new Set(card.options).size, where).toBe(4);
      for (const item of card.options) {
        expect(item.trim().length, where).toBeGreaterThan(0);
        expect(item.length, where).toBeLessThanOrEqual(34);
      }
    }
    if (card.kind === "meld" || card.kind === "whosaid") expect(card.options).toEqual([]);
  }
});

test("answers are checked: a scale step, one short word, a short line, or a full ranking", () => {
  expect(validatePartyAnswer("takes", { type: "choice", value: 3 })).toEqual({ type: "choice", value: 3 });
  expect(validatePartyAnswer("takes", { type: "choice", value: 4 })).toBeNull();
  expect(validatePartyAnswer("meld", { type: "done", text: "  Sunshine " })).toEqual({ type: "done", text: "Sunshine" });
  expect(validatePartyAnswer("meld", { type: "done", text: "" })).toBeNull();
  expect(validatePartyAnswer("meld", { type: "done", text: "x".repeat(25) })).toBeNull();
  expect(validatePartyAnswer("whosaid", { type: "done", text: "x".repeat(140) })).not.toBeNull();
  expect(validatePartyAnswer("whosaid", { type: "done", text: "x".repeat(141) })).toBeNull();
  expect(validatePartyAnswer("rank", { type: "choice", value: "2,0,3,1" })).toEqual({ type: "choice", value: "2,0,3,1" });
  for (const bad of ["0,0,1,2", "0,1,2", "0,1,2,4", "a,b,c,d", 3])
    expect(validatePartyAnswer("rank", { type: "choice", value: bad })).toBeNull();
  // Through the room's own answer check, a pass is always allowed.
  expect(validateOnlineAnswer("meld", { type: "pass" }, table(3))).toEqual({ type: "pass" });
  expect(() => validateOnlineAnswer("meld", { type: "done", text: "two words are fine but this is far too long" }, table(3))).toThrow();
  expect(() => validateOnlineAnswer("rank", { type: "choice", value: "9" }, table(3))).toThrow();
});

test("Hot Takes: nothing is shown until everyone has picked, then the split is counted", () => {
  const r = room("takes");
  const three = [choice("a", 0), choice("b", 1), choice("c", 3)];
  const waiting = projectChoices(r, table(4), three, "d");
  expect(waiting.complete).toBe(false);
  expect(waiting.choices).toEqual([]);
  const all = projectChoices(r, table(4), [...three, choice("d", 0)], "d");
  expect(all.complete).toBe(true);
  expect(all.choices).toHaveLength(4);
  expect(all.outcome).toMatchObject({ passed: false, agree: 3, disagree: 1, split: true, unanimous: false });
  expect(all.outcome.steps[0].ids).toEqual(["a", "d"]);
  const same = projectChoices(r, table(3), [choice("a", 2), choice("b", 2), choice("c", 2)], "a");
  expect(same.outcome).toMatchObject({ unanimous: true, split: false });
  const leaning = takesOutcome([choice("a", 0), choice("b", 1)]);
  expect(leaning).toMatchObject({ split: false, unanimous: false, agree: 2 });
  // A pass is left out; fewer than two real picks passes the round, as with two players.
  expect(projectChoices(r, table(3), [pass("a"), choice("b", 1), choice("c", 1)], "a").outcome.passed).toBe(false);
  expect(projectChoices(r, table(2), [pass("a"), choice("b", 1)], "a").outcome.passed).toBe(true);
});

test("Mind Meld: matching words are found whatever the capitals, plurals or small words", () => {
  expect(normalizeWord("The Dogs!")).toBe("dog");
  expect(normalizeWord("  dog ")).toBe("dog");
  expect(normalizeWord("Grass")).toBe("grass");
  expect(normalizeWord("a  Big   cat")).toBe("big cat");
  const r = room("meld");
  const answers = [said("a", "Sunshine"), said("b", "sunshine!"), said("c", "Rain"), said("d", "the Suns")];
  const waiting = projectChoices(r, table(4), answers.slice(0, 3), "d");
  expect(waiting.complete).toBe(false);
  expect(JSON.stringify(waiting)).not.toContain("Sunshine");
  const done = projectChoices(r, table(4), answers, "d");
  expect(done.complete).toBe(true);
  expect(done.outcome.matched).toBe(true);
  expect(done.outcome.melds).toEqual([{ word: "Sunshine", ids: ["a", "b"] }]);
  expect(done.outcome.everyone).toBe(false);
  const everyone = meldOutcome([said("a", "Pizza"), said("b", "pizzas"), said("c", "PIZZA")], 3);
  expect(everyone).toMatchObject({ matched: true, everyone: true });
  expect(meldOutcome([said("a", "Pizza"), said("b", "Pasta")], 2)).toMatchObject({ matched: false, melds: [] });
});

test("Rank It: the room's order, the player closest to it, and the pair most alike", () => {
  const first = rankOutcome([choice("a", "0,1,2,3"), choice("b", "0,1,2,3"), choice("c", "3,2,1,0")]);
  expect(first.consensus).toEqual([0, 1, 2, 3]);
  expect(first.totals).toEqual([6, 5, 4, 3]);
  expect(first.twins).toEqual({ a: "a", b: "b", match: 100 });
  expect(first.closest.at(-1)).toEqual({ id: "c", match: 0 });
  const r = room("rank");
  const some = [choice("a", "0,1,2,3"), choice("b", "1,0,2,3")];
  const waiting = projectChoices(r, table(3), some, "c");
  expect(waiting.complete).toBe(false);
  expect(waiting.choices).toEqual([]);
  const done = projectChoices(r, table(3), [...some, choice("c", "0,1,3,2")], "c");
  expect(done.complete).toBe(true);
  expect(done.outcome.consensus).toHaveLength(4);
  expect(done.outcome.closest).toHaveLength(3);
  // Two players can still compare: the pair is the twins.
  expect(rankOutcome([choice("a", "0,1,2,3"), choice("b", "3,2,1,0")]).twins!.match).toBe(0);
});

test("Who Said It?: lines are shuffled without their writers, then guessed, then revealed", () => {
  const r = room("whosaid");
  const written = [said("a", "I once adopted a goose."), said("b", "I can't whistle."), said("c", "I hid from a mascot."), said("d", "I own six umbrellas.")];
  // While people are still writing, nothing is shown.
  const writing = projectChoices(r, table(4), written.slice(0, 3), "a");
  expect(writing.choicesComplete).toBe(false);
  expect(writing.lines ?? []).toEqual([]);
  // Once all four have written, the lines appear, with no writers, and the answers stay hidden.
  const guessing = projectChoices(r, table(4), written, "a");
  expect(guessing.choicesComplete).toBe(true);
  expect(guessing.complete).toBe(false);
  expect(guessing.choices).toEqual([]);
  expect(guessing.lines).toHaveLength(4);
  expect(JSON.stringify(guessing)).not.toMatch(/"authorId"|"profile_id"/);
  expect(guessing.outcome).toEqual({ passed: false });
  expect(typeof guessing.yourLine).toBe("number");
  // The same lines come in the same order for every player, and not in seat order.
  const forB = guessLines(r, written, "b");
  expect(forB.lines).toEqual(guessLines(r, written, "a").lines);
  const orders = new Set<string>();
  for (let round = 1; round <= 12; round++)
    orders.add(lineOrder({ ...r, round_number: round }, written).map((l) => l.id).join(""));
  expect(orders.size).toBeGreaterThan(3);
});
test("Who Said It?: a guess must give every other line a different writer, and each guess is scored", () => {
  const r = room("whosaid");
  const written = [said("a", "Line from A"), said("b", "Line from B"), said("c", "Line from C"), said("d", "Line from D")];
  const lines = lineOrder(r, written);
  const writerOf = (id: string) => lines.find((l) => l.id === id)!.index;
  const perfect = (me: string) =>
    ({ type: "guess", map: Object.fromEntries(lines.filter((l) => l.id !== me).map((l) => [String(l.index), l.id])) });
  expect(guessAnswer(perfect("a"), r, written, "a")).toMatchObject({ type: "guess" });
  expect(guessAnswer({ type: "pass" }, r, written, "a")).toEqual({ type: "pass" });
  // Wrong shapes are refused.
  expect(() => guessAnswer({ type: "guess", map: {} }, r, written, "a")).toThrow();
  expect(() => guessAnswer({ type: "guess" }, r, written, "a")).toThrow();
  const duplicated = perfect("a") as any;
  const keys = Object.keys(duplicated.map);
  duplicated.map[keys[1]] = duplicated.map[keys[0]];
  expect(() => guessAnswer(duplicated, r, written, "a")).toThrow();
  const toSelf = perfect("a") as any;
  toSelf.map[keys[0]] = "a";
  expect(() => guessAnswer(toSelf, r, written, "a")).toThrow();
  // Everyone guesses; b gets one wrong by swapping two writers.
  const swapped = perfect("b") as any;
  const [k1, k2] = Object.keys(swapped.map);
  [swapped.map[k1], swapped.map[k2]] = [swapped.map[k2], swapped.map[k1]];
  const withGuesses = [
    { ...written[0], reflection: perfect("a") },
    { ...written[1], reflection: swapped },
    { ...written[2], reflection: perfect("c") },
    { ...written[3], reflection: { type: "pass" } },
  ];
  const done = projectChoices(r, table(4), withGuesses, "a");
  expect(done.complete).toBe(true);
  expect(done.choices).toHaveLength(4);
  const outcome = whoSaidOutcome(r, withGuesses);
  expect(outcome.scores.find((s: any) => s.id === "a")).toEqual({ id: "a", right: 3, of: 3 });
  expect(outcome.scores.find((s: any) => s.id === "b")).toEqual({ id: "b", right: 1, of: 3 });
  expect(outcome.scores.find((s: any) => s.id === "d")).toBeUndefined();
  expect(outcome.reveal.find((l: any) => l.authorId === "c")).toMatchObject({ index: writerOf("c"), text: "Line from C" });
  // The guess phase waits for every writer, and a pass counts as done.
  const waiting = projectChoices(r, table(4), withGuesses.slice(0, 3), "a");
  expect(waiting.complete).toBe(false);
});
test("Who Said It? passes the round when fewer than three lines were written", () => {
  const r = room("whosaid");
  const result = projectChoices(r, table(3), [said("a", "One"), said("b", "Two"), pass("c")], "a");
  expect(result.complete).toBe(true);
  expect(result.outcome.passed).toBe(true);
  expect(result.lines ?? []).toEqual([]);
});

test("the sizes: Who Said It? needs three, Both Sides is two, a mix adapts", () => {
  expect(sizeProblem("whosaid", 2)).toMatch(/at least three/i);
  expect(sizeProblem("whosaid", 3)).toBeNull();
  expect(sizeProblem("whosaid", 8)).toBeNull();
  for (const game of ["takes", "meld", "rank"]) {
    expect(sizeProblem(game, 2)).toBeNull();
    expect(sizeProblem(game, 8)).toBeNull();
  }
  const roster = ["truth", "bothsides", "whosaid", "takes"];
  expect(gamesFor(roster, 2)).toEqual(["truth", "bothsides", "takes"]);
  expect(gamesFor(roster, 3)).toEqual(["truth", "whosaid", "takes"]);
});

test("rooms for the party games are validated, and older open tabs are asked to reload", () => {
  for (const mode of ["takes", "meld", "whosaid", "rank"])
    expect(validateRoomConfig({ mode, heat: "bold", rounds: 8, deep: false, edition: 3, preset: "custom" })).toMatchObject({ mode });
  expect(hasPartyGames({ mode: "takes" })).toBe(true);
  expect(hasPartyGames({ mode: "mix", game_roster: allGames })).toBe(true);
  expect(hasPartyGames({ mode: "mix", game_roster: ["truth", "never", "likely", "rather"] })).toBe(false);
  expect(hasPartyGames({ mode: "bothsides" })).toBe(false);
  expect(clientKnowsPartyGames({ "x-afterhours-games": "bothsides,party" })).toBe(true);
  expect(clientKnowsBothSides({ "x-afterhours-games": "bothsides,party" })).toBe(true);
  expect(clientKnowsPartyGames({ "x-afterhours-games": "bothsides" })).toBe(false);
  expect(clientKnowsPartyGames({})).toBe(false);
});

test("until migration 017 is applied the party games are left out of mixes and refused plainly", async () => {
  const before = { query: async () => ({ rows: [{ def: "CHECK (mode IN ('truth','bothsides'))" }] }) };
  await expect(partyReady(before, "takes", allGames)).rejects.toMatchObject({ status: 409 });
  // The check is remembered for a minute, so a fresh module state is not needed to see the roster trimmed.
  const trimmed = await partyReady(before, "mix", allGames);
  expect(trimmed).toEqual(allGames.filter((g: string) => !["takes", "meld", "whosaid", "rank"].includes(g)));
});
