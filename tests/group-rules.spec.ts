import { test, expect } from "@playwright/test";
import { projectChoices, validateOnlineAnswer } from "../server/online-api.mjs";
import {
  closingProjection,
  nightAction,
  recordRound,
} from "../server/night-rounds.mjs";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  actorOf,
  gamesFor,
  roundPlayers,
  sizeProblem,
} from "../server/room-rules.mjs";

// Rooms hold two to eight players. These are the rules for a table of any size,
// tested without a database.
const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
const table = (n: number, joined: Record<string, number> = {}) =>
  ids.slice(0, n).map((id) => ({ id, joined_round: joined[id] ?? 0 }));
const choice = (id: string, value: unknown, reflection?: unknown) => ({
  profile_id: id,
  answer: { type: "choice", value },
  ...(reflection ? { reflection } : {}),
});
const pass = (id: string) => ({ profile_id: id, answer: { type: "pass" } });
const room = (game: string, extra: Record<string, unknown> = {}) => ({
  status: "playing",
  round_number: 3,
  turn_index: 0,
  current_game: game,
  current_card: { options: ["w", "x", "y", "z"], text: "card" },
  ...extra,
});

test("a room holds two to eight players, with the limits in one place", () => {
  expect(MIN_PLAYERS).toBe(2);
  expect(MAX_PLAYERS).toBe(8);
  expect(sizeProblem("mix", 1)).toMatch(/at least two/i);
  expect(sizeProblem("mix", 2)).toBeNull();
  expect(sizeProblem("together", 8)).toBeNull();
  expect(sizeProblem("together", 9)).toMatch(/up to 8/);
});

test("who is playing: everyone in the lounge, newcomers wait for the next card, everyone at the end", () => {
  const members = table(4, { d: 3 });
  expect(roundPlayers({ status: "waiting", round_number: 0 }, members)).toHaveLength(4);
  expect(roundPlayers({ status: "playing", round_number: 3 }, members).map((m) => m.id)).toEqual(["a", "b", "c"]);
  expect(roundPlayers({ status: "playing", round_number: 4 }, members)).toHaveLength(4);
  expect(roundPlayers({ status: "finished", round_number: 16 }, members)).toHaveLength(4);
  // Rooms from before mid-game joining have no join round: everyone is in.
  expect(roundPlayers({ status: "playing", round_number: 1 }, [{ id: "a" }, { id: "b" }])).toHaveLength(2);
});

test("turns rotate through every player, skipping anyone who is only watching", () => {
  const members = table(4, { d: 5 });
  const seen = [];
  for (let turn = 0; turn < 6; turn++)
    seen.push(actorOf({ status: "playing", round_number: 5, turn_index: turn }, members)?.id);
  // d joined during round 5, so d is not dealt a turn until round 6.
  expect(seen).toEqual(["a", "b", "c", "a", "b", "c"]);
  const later = [];
  for (let turn = 0; turn < 8; turn++)
    later.push(actorOf({ status: "playing", round_number: 6, turn_index: turn }, members)?.id);
  expect(new Set(later)).toEqual(new Set(["a", "b", "c", "d"]));
});

test("truth or dare needs only the player whose turn it is; the others read along", () => {
  const members = table(4);
  const r = room("truth", { turn_index: 6 }); // 6 % 4 = c
  expect(projectChoices(r, members, [], "a").complete).toBe(false);
  const answered = projectChoices(r, members, [{ profile_id: "c", answer: { type: "done", text: "I once…" } }], "a");
  expect(answered.complete).toBe(true);
  expect(answered.choices).toEqual([{ id: "c", answer: { type: "done", text: "I once…" } }]);
});

test("never have I ever, would you rather and most likely to wait for all four, then list them all", () => {
  const members = table(4);
  for (const game of ["never", "rather", "likely"]) {
    const r = room(game);
    const three = [choice("a", 0), choice("b", 1), choice("c", 0)];
    const hidden = projectChoices(r, members, three, "d");
    expect(hidden.complete, game).toBe(false);
    expect(hidden.choices, game).toEqual([]);
    expect(hidden.responded, game).toHaveLength(3);
    const all = projectChoices(r, members, [...three, choice("d", 1)], "d");
    expect(all.complete, game).toBe(true);
    expect(all.choices.map((c: any) => c.id), game).toEqual(["a", "b", "c", "d"]);
  }
});

test("someone who joined this round is not waited for and their answer is not counted", () => {
  const members = table(4, { d: 3 });
  const r = room("rather");
  const done = projectChoices(r, members, [choice("a", 0), choice("b", 1), choice("c", 1)], "a");
  expect(done.complete).toBe(true);
  const withWatcher = projectChoices(r, members, [choice("a", 0), choice("b", 1), choice("c", 1), choice("d", 0)], "a");
  expect(withWatcher.choices.map((c: any) => c.id)).toEqual(["a", "b", "c"]);
  // Next round they are in.
  expect(projectChoices({ ...r, round_number: 4 }, members, [choice("a", 0), choice("b", 1), choice("c", 1)], "a").complete).toBe(false);
});

test("most likely to lets you pick anyone at the table, and only people at the table", () => {
  const members = table(5);
  expect(validateOnlineAnswer("likely", { type: "choice", value: "e" }, members)).toEqual({ type: "choice", value: "e" });
  expect(() => validateOnlineAnswer("likely", { type: "choice", value: "z" }, members)).toThrow();
});

test("two truths and a lie: one writer, every other player guesses, and each guess is counted", () => {
  const members = table(4);
  const r = room("lies", { turn_index: 0, round_secret: { lie: 2, fingerprint: "SECRET" }, current_card: { options: ["x", "y", "z"] } });
  // The writer a does not answer; the other three do.
  const waiting = projectChoices(r, members, [choice("b", 2), choice("c", 0)], "a");
  expect(waiting.choicesComplete).toBe(false);
  expect(waiting.outcome).toBeNull();
  expect(JSON.stringify(waiting)).not.toContain("SECRET");
  const done = projectChoices(r, members, [choice("b", 2), choice("c", 0), choice("d", 2)], "a");
  expect(done.complete).toBe(true);
  expect(done.outcome).toMatchObject({
    passed: false,
    correctIndex: 2,
    rightCount: 2,
    guessedRight: false,
    guessers: [
      { id: "b", right: true },
      { id: "c", right: false },
      { id: "d", right: true },
    ],
  });
});

test("in two truths and a lie one guesser passing does not end the round for the rest", () => {
  const members = table(4);
  const r = room("lies", { round_secret: { lie: 1 }, current_card: { options: ["x", "y", "z"] } });
  const result = projectChoices(r, members, [pass("b"), choice("c", 1), choice("d", 1)], "a");
  expect(result.outcome).toMatchObject({ passed: false, rightCount: 2, guessedRight: true });
  expect(result.outcome.guessers.map((g: any) => g.id)).toEqual(["c", "d"]);
  // With two players, the only guesser passing still passes the round, as before.
  const two = projectChoices(r, table(2), [pass("b")], "a");
  expect(two.outcome.passed).toBe(true);
});

test("how well do you know me: the subject answers, everyone else guesses, and each match is shown", () => {
  const members = table(4);
  const r = room("knowme", { turn_index: 1 }); // the subject is b
  const answers = [choice("a", 2), choice("b", 2), choice("c", 0), choice("d", 2)];
  expect(projectChoices(r, members, answers.slice(0, 3), "a").complete).toBe(false);
  const done = projectChoices(r, members, answers, "a");
  expect(done.complete).toBe(true);
  expect(done.outcome).toMatchObject({
    passed: false,
    rightCount: 2,
    guessedRight: false,
    guessers: [
      { id: "a", right: true },
      { id: "c", right: false },
      { id: "d", right: true },
    ],
  });
  // The subject passing passes the round for everyone.
  const skipped = projectChoices(r, members, [choice("a", 2), pass("b"), choice("c", 0), choice("d", 2)], "a");
  expect(skipped.outcome.passed).toBe(true);
});

test("we belong together: shows groups of matching answers, and everyone-the-same when it happens", () => {
  const members = table(5);
  const r = room("together");
  const answers = [choice("a", 1), choice("b", 3), choice("c", 1), choice("d", 1), choice("e", 3)];
  const result = projectChoices(r, members, answers.slice(0, 4), "a");
  expect(result.choicesComplete).toBe(false);
  expect(result.choices).toEqual([]);
  const done = projectChoices(r, members, answers, "a");
  expect(done.choicesComplete).toBe(true);
  expect(done.outcome).toMatchObject({
    matched: true,
    everyone: false,
    groups: [
      { value: 1, ids: ["a", "c", "d"] },
      { value: 3, ids: ["b", "e"] },
    ],
  });
  const same = projectChoices(r, table(3), [choice("a", 2), choice("b", 2), choice("c", 2)], "a");
  expect(same.outcome).toMatchObject({ matched: true, everyone: true });
  const apart = projectChoices(r, table(3), [choice("a", 0), choice("b", 1), choice("c", 2)], "a");
  expect(apart.outcome).toMatchObject({ matched: false, everyone: false });
});

test("we belong together: a pass is left out of the groups, and the round only passes when too few choose", () => {
  const r = room("together");
  const result = projectChoices(r, table(4), [choice("a", 1), pass("b"), choice("c", 1), choice("d", 0)], "a");
  expect(result.outcome.passed).toBe(false);
  expect(result.outcome.groups).toEqual([
    { value: 1, ids: ["a", "c"] },
    { value: 0, ids: ["d"] },
  ]);
  expect(projectChoices(r, table(2), [choice("a", 1), pass("b")], "a").outcome.passed).toBe(true);
  expect(projectChoices(r, table(4), [pass("a"), pass("b"), pass("c"), choice("d", 1)], "a").outcome.passed).toBe(true);
});

test("we belong together: reflections wait for every player who chose, and stay private until then", () => {
  const r = room("together");
  const note = { type: "done", text: "PRIVATE REFLECTION" };
  const partial = projectChoices(
    r,
    table(3),
    [choice("a", 1, note), choice("b", 1), choice("c", 2, { type: "pass" })],
    "b",
  );
  expect(partial.choicesComplete).toBe(true);
  expect(partial.complete).toBe(false);
  expect(partial.reflections).toEqual([]);
  expect(JSON.stringify(partial)).not.toContain("PRIVATE REFLECTION");
  const all = projectChoices(
    r,
    table(3),
    [choice("a", 1, note), choice("b", 1, { type: "done", text: "me too" }), choice("c", 2, { type: "pass" })],
    "b",
  );
  expect(all.complete).toBe(true);
  expect(all.reflections).toHaveLength(3);
  // Someone who passed on the choice has nothing to reflect on.
  const passer = projectChoices(
    r,
    table(3),
    [choice("a", 1, note), choice("b", 1, note), pass("c")],
    "b",
  );
  expect(passer.complete).toBe(true);
});

test("both sides stays a two-player game: skipped by a mix of three or more, refused on its own", () => {
  const roster = ["truth", "never", "bothsides", "likely"];
  expect(gamesFor(roster, 2)).toEqual(roster);
  expect(gamesFor(roster, 3)).toEqual(["truth", "never", "likely"]);
  expect(sizeProblem("bothsides", 2)).toBeNull();
  expect(sizeProblem("bothsides", 3)).toMatch(/exactly two/i);
  // Three players never get a Both Sides comparison, even if answers existed.
  const r = room("bothsides");
  const answers = ["a", "b", "c"].map((id) => choice(id, "0:1"));
  expect(projectChoices(r, table(3), answers, "a").outcome).toEqual({ passed: false });
  const two = projectChoices(r, table(2), answers.slice(0, 2), "a");
  expect(two.outcome.views).toHaveLength(2);
});

test("last call is complete when everyone playing has written their line", () => {
  const members = table(4);
  const rows = ["a", "b", "c"].map((id) => ({ profile_id: id, answer: { type: "done", text: "LINE-" + id } }));
  const waiting = closingProjection(members, rows, "d", { status: "playing", round_number: 16 });
  expect(waiting.complete).toBe(false);
  expect(JSON.stringify(waiting)).not.toContain("LINE-a");
  const full = closingProjection(members, [...rows, { profile_id: "d", answer: { type: "pass" } }], "d", { status: "playing", round_number: 16 });
  expect(full.complete).toBe(true);
  expect(full.choices).toHaveLength(4);
  expect(closingProjection(table(1), [], "a").complete).toBe(false);
});

test("the night recap counts every guesser and notes when anyone matched", async () => {
  const c = { query: async () => ({ rows: [] }) };
  const base = () => ({ experience_version: 3, night_id: "n", extras: {}, round_number: 1 });
  const lies: any = { ...base(), current_game: "lies" };
  await recordRound(c, lies, table(4), {
    complete: true,
    outcome: { passed: false, guessers: [{ id: "b", right: true }, { id: "c", right: false }, { id: "d", right: true }], guessedRight: false },
  }, [choice("b", 2), choice("c", 0), choice("d", 2)]);
  expect(lies.extras.recap).toMatchObject({ rounds: 1, guesses: 3, correct: 2 });
  const together: any = { ...base(), current_game: "together" };
  await recordRound(c, together, table(4), { complete: true, outcome: { passed: false, matched: true } }, [choice("a", 1), choice("b", 1)]);
  expect(together.extras.recap).toMatchObject({ together: 1, matches: 1 });
  // The two-player shape still counts one guess.
  const knowme: any = { ...base(), current_game: "knowme" };
  await recordRound(c, knowme, table(2), { complete: true, outcome: { passed: false, guessedRight: true } }, [choice("a", 1)]);
  expect(knowme.extras.recap).toMatchObject({ guesses: 1, correct: 1 });
});

const everyone = (n: number) => ({
  query: async () => ({
    rows: ids.slice(0, n).map((id) => ({ id, preferences: { ceiling: "bold" } })),
  }),
});
test("a mood change needs a yes from everyone playing, not just two", async () => {
  const members = table(4);
  const r: any = {
    experience_version: 3,
    status: "playing",
    round_number: 2,
    current_game: "rather",
    intensity: "chill",
    deep: false,
    extras: { moodProposal: { id: "p", heat: "bold", deep: false, votes: ["a"] } },
  };
  const vote = (id: string) => nightAction(everyone(4), r, members, { id }, "mood-vote", { round: 2, proposalId: "p", yes: true }, {});
  await vote("b");
  await vote("c");
  expect(r.intensity).toBe("chill");
  await vote("d");
  expect(r.intensity).toBe("bold");
  expect(r.extras.moodNotice).toMatch(/everyone agreed/i);
});

test("someone only watching this round cannot react, mark ready or vote", async () => {
  const players = table(3); // d joined this round and is not in the list of players
  const r: any = { experience_version: 3, status: "playing", round_number: 3, current_game: "rather", extras: {} };
  for (const action of ["ready", "reaction", "follow-up", "mood-vote"])
    await expect(
      nightAction(everyone(4), r, players, { id: "d" }, action, { round: 3, kind: "Ha", proposalId: "x", yes: true }, { complete: true, choices: [] }),
    ).rejects.toMatchObject({ status: 403 });
});

test("reactions work for a bigger table: Same needs a matching answer; Tell me more goes to the person it is about", async () => {
  const members = table(4);
  const r: any = { experience_version: 3, status: "playing", round_number: 3, turn_index: 1, current_game: "truth", night_id: "n", extras: {} };
  const c = { query: async () => ({ rows: [] }) };
  const choices = [
    { id: "a", answer: { type: "choice", value: 1 } },
    { id: "b", answer: { type: "choice", value: 1 } },
    { id: "c", answer: { type: "choice", value: 2 } },
  ];
  const result = { complete: true, outcome: {}, choices };
  await expect(nightAction(c, r, members, { id: "c", display_name: "c" }, "reaction", { round: 3, kind: "Same" }, result)).rejects.toMatchObject({ status: 400 });
  await nightAction(c, r, members, { id: "a", display_name: "a" }, "reaction", { round: 3, kind: "Same" }, result);
  // The truth is b's (turn 1 of 4), so a's request goes to b.
  await nightAction(c, r, members, { id: "a", display_name: "a" }, "reaction", { round: 3, kind: "Tell me more" }, result);
  expect(r.extras.storyRequests[0]).toMatchObject({ from: "a", to: "b" });
  // Reacting to your own truth in a bigger room needs a chosen person.
  await expect(nightAction(c, r, members, { id: "b", display_name: "b" }, "reaction", { round: 3, kind: "Tell me more" }, result)).rejects.toMatchObject({ status: 400 });
  await nightAction(c, r, members, { id: "b", display_name: "b" }, "reaction", { round: 3, kind: "Tell me more", to: "d" }, result);
  expect(r.extras.storyRequests[1]).toMatchObject({ from: "b", to: "d" });
});

test("dealing again stays for two players; a bigger table uses the host's next game instead", async () => {
  const r: any = { experience_version: 3, status: "finished", round_number: 8, extras: {} };
  await expect(
    nightAction(everyone(3), r, table(3), { id: "a" }, "rematch", { yes: true }, {}),
  ).rejects.toMatchObject({ status: 409 });
});
