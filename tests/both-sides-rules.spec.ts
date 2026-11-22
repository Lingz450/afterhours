import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test, expect } from "@playwright/test";
import { bothSidesCards } from "../server/both-sides-cards.mjs";
import { connectionCards } from "../server/connection-cards.mjs";
import {
  allGames,
  clientKnowsBothSides,
  connectionGames,
  drawConnection,
  hasBothSides,
} from "../server/connection-games.mjs";
import { validateRoomConfig } from "../server/create-account-room.mjs";
import { projectChoices, validateOnlineAnswer } from "../server/online-api.mjs";
import { fillStem, parseBothSides } from "../src/lib/both-sides";

const PRONOUNS =
  /\b(i|me|my|mine|you|your|yours|they|their|them|theirs|he|she|we|us|our|ours|him|her|his|hers)\b/i;
const GENDERED =
  /\b(boyfriend|girlfriend|husband|wife|he|she|him|her|his|hers)\b/i;
// {who} is "you" or a name, so it can never be the subject of agreeing verbs.
const BAD_SUBJECT = /\b(does|do|is|are|was|were|has|have)\s+\{who\}/i;

test("both sides has a large, varied, original catalogue with stable unique identities", () => {
  const byHeat = (heat: string) =>
    bothSidesCards.filter((c: { heat: string }) => c.heat === heat);
  expect(bothSidesCards.length).toBeGreaterThanOrEqual(1100);
  expect(byHeat("chill").length).toBeGreaterThanOrEqual(400);
  expect(byHeat("bold").length).toBeGreaterThanOrEqual(360);
  expect(byHeat("afterdark").length).toBeGreaterThanOrEqual(340);
  const ids = bothSidesCards.map((c: { id: string }) => c.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(
    ids.every((id: string) =>
      /^bothsides-(chill|bold|afterdark)-\d{3}$/.test(id),
    ),
  ).toBe(true);
  const stems = bothSidesCards.map((c: { text: string }) =>
    c.text.toLowerCase().normalize("NFKC"),
  );
  expect(new Set(stems).size).toBe(stems.length);
  // Never collides with the existing connection catalogue.
  const existing = new Set(connectionCards.map((c: { id: string }) => c.id));
  expect(ids.some((id: string) => existing.has(id))).toBe(false);
  // No stem is a copy of an older card.
  const old = new Set(
    connectionCards.map((c: { text: string }) => c.text.toLowerCase()),
  );
  expect(stems.some((s: string) => old.has(s))).toBe(false);
});

test("every both sides card reads naturally for 'you' and for a partner's name", () => {
  // Native assertions keep the full 1,100-card audit without creating tens of
  // thousands of browser-test reporting steps for synchronous catalogue data.
  for (const card of bothSidesCards) {
    assert.equal(card.kind, "bothsides", card.id);
    assert.ok(card.text.length <= 110, card.id);
    assert.match(card.text, /\{(who|whose|Whose)\}/, card.id);
    assert.doesNotMatch(
      card.text.replace(/\{(who|whose|Whose)\}/g, ""),
      /[{}]/,
      card.id,
    );
    assert.doesNotMatch(card.text, BAD_SUBJECT, card.id);
    assert.equal(
      GENDERED.test(card.text) || GENDERED.test(card.followUp),
      false,
      card.id,
    );
    assert.equal(card.options.length, 4, card.id);
    assert.equal(
      new Set(card.options.map((o: string) => o.toLowerCase())).size,
      4,
      card.id,
    );
    for (const option of card.options) {
      assert.equal(PRONOUNS.test(option), false, `${card.id}: ${option}`);
      assert.ok(option.length <= 60, card.id);
    }
    assert.ok(
      card.followUp.length > 10 && card.followUp.length <= 110,
      card.id,
    );
    assert.doesNotMatch(card.followUp, /[{}]/, card.id);
    for (const name of ["you", "Jules"]) {
      const text = fillStem(card.text, name);
      assert.doesNotMatch(text, /[{}]/, card.id);
      assert.doesNotMatch(text, /\byou's\b/i, card.id);
    }
  }
  expect(fillStem("What’s {whose} style?", "you")).toBe("What’s your style?");
  expect(fillStem("{Whose} laugh is…", "Jules")).toBe("Jules’s laugh is…");
  expect(fillStem("Describe {who}.", "you")).toBe("Describe you.");
});

test("answers are two picks in one string and anything else is rejected", () => {
  const members = [{ id: "a" }, { id: "b" }];
  expect(
    validateOnlineAnswer(
      "bothsides",
      { type: "choice", value: "2:3" },
      members,
    ),
  ).toEqual({ type: "choice", value: "2:3" });
  expect(validateOnlineAnswer("bothsides", { type: "pass" }, members)).toEqual({
    type: "pass",
  });
  for (const value of [
    "4:0",
    "0:4",
    "2",
    "2:3 ",
    " 2:3",
    "-1:0",
    2,
    null,
    { self: 1, other: 2 },
  ])
    expect(() =>
      validateOnlineAnswer("bothsides", { type: "choice", value }, members),
    ).toThrow();
  expect(parseBothSides("1:3")).toEqual({ self: 1, other: 3 });
  expect(parseBothSides("9:9")).toBeNull();
  expect(parseBothSides(undefined)).toBeNull();
});

test("partner picks stay hidden until both have answered, then each view is compared", () => {
  const members = [{ id: "a" }, { id: "b" }];
  const room = {
    current_game: "bothsides",
    current_card: { options: ["w", "x", "y", "z"] },
    turn_index: 0,
  };
  const a = { profile_id: "a", answer: { type: "choice", value: "0:2" } };
  const b = { profile_id: "b", answer: { type: "choice", value: "2:1" } };
  const waiting = projectChoices(room, members, [a], "b");
  expect(waiting.complete).toBe(false);
  expect(waiting.choices).toEqual([]);
  expect(waiting.outcome).toBeNull();
  expect(waiting.yourAnswer).toBeNull();
  expect(JSON.stringify(waiting)).not.toContain("0:2");
  // The one who answered sees their own answer, never the partner's.
  expect(projectChoices(room, members, [a], "a").yourAnswer).toEqual(a.answer);

  const done = projectChoices(room, members, [a, b], "a");
  expect(done.complete).toBe(true);
  // a says self=0, b says about a = 1 -> different. b says self=2, a says about b = 2 -> same.
  expect(done.outcome).toEqual({
    passed: false,
    matches: 1,
    views: [
      { id: "a", self: 0, seen: 1, same: false },
      { id: "b", self: 2, seen: 2, same: true },
    ],
  });
  const full = projectChoices(
    room,
    members,
    [
      { profile_id: "a", answer: { type: "choice", value: "3:3" } },
      { profile_id: "b", answer: { type: "choice", value: "3:3" } },
    ],
    "b",
  );
  expect(full.outcome?.matches).toBe(2);
  const none = projectChoices(
    room,
    members,
    [
      { profile_id: "a", answer: { type: "choice", value: "0:0" } },
      { profile_id: "b", answer: { type: "choice", value: "1:1" } },
    ],
    "b",
  );
  expect(none.outcome?.matches).toBe(0);
});

test("a pass ends the round without revealing anyone's picks", () => {
  const members = [{ id: "a" }, { id: "b" }];
  const room = {
    current_game: "bothsides",
    current_card: { options: ["w", "x", "y", "z"] },
    turn_index: 0,
  };
  const result = projectChoices(
    room,
    members,
    [
      { profile_id: "a", answer: { type: "pass" } },
      { profile_id: "b", answer: { type: "choice", value: "1:1" } },
    ],
    "a",
  );
  expect(result.complete).toBe(true);
  expect(result.outcome).toEqual({ passed: true });
});

test("both sides joins the roster, the room rules and the stale-tab guard", () => {
  expect(connectionGames).toContain("bothsides");
  expect(allGames).toContain("bothsides");
  expect(allGames).toHaveLength(12);
  expect(
    validateRoomConfig({
      mode: "bothsides",
      heat: "bold",
      rounds: 8,
      deep: true,
      edition: 2,
    }),
  ).toMatchObject({ mode: "bothsides" });
  expect(() =>
    validateRoomConfig({ mode: "nope", heat: "bold", rounds: 8, deep: true }),
  ).toThrow();
  expect(hasBothSides({ mode: "bothsides" })).toBe(true);
  expect(hasBothSides({ mode: "mix", game_roster: allGames })).toBe(true);
  // Rooms made before this game keep their stored seven-game roster.
  expect(
    hasBothSides({
      mode: "mix",
      game_roster: [
        "truth",
        "never",
        "likely",
        "rather",
        "lies",
        "knowme",
        "together",
      ],
    }),
  ).toBe(false);
  expect(hasBothSides({ mode: "truth" })).toBe(false);
  expect(clientKnowsBothSides({ "x-afterhours-games": "bothsides" })).toBe(
    true,
  );
  expect(clientKnowsBothSides({ "x-afterhours-edition": "2" })).toBe(false);
});

function fakeClient(seen: string[] = []) {
  const inserted: unknown[][] = [];
  return {
    inserted,
    query: async (sql: string, params: unknown[] = []) => {
      if (/FROM afterhours\.played_connection_cards/.test(sql))
        return { rows: seen.map((card_id) => ({ card_id })) };
      if (/INSERT INTO afterhours\.played_connection_cards/.test(sql)) {
        inserted.push(params);
        return { rows: [] };
      }
      return { rows: [] };
    },
  };
}
const pair = [{ id: "a" }, { id: "b" }];

test("drawing a both sides card respects mood, depth and each account's history", async () => {
  for (const heat of ["chill", "bold", "afterdark"]) {
    const room: any = {
      current_game: "bothsides",
      intensity: heat,
      deep: false,
      used_cards: [],
    };
    const client = fakeClient();
    expect(await drawConnection(client, room, pair)).toBe(true);
    expect(room.current_card.kind).toBe("bothsides");
    expect(room.current_card.id).toMatch(new RegExp(`^bothsides-${heat}-`));
    expect(room.current_card.options).toHaveLength(4);
    expect(room.current_card.followUp).not.toContain("Go deeper");
    expect(client.inserted[0]).toEqual([["a", "b"], room.current_card.id]);
  }
  const deep: any = {
    current_game: "bothsides",
    intensity: "bold",
    deep: true,
    used_cards: [],
  };
  await drawConnection(fakeClient(), deep, pair);
  expect(deep.current_card.followUp).toContain("Go deeper");

  // If an account has seen every card but one, that one is drawn.
  const chill = bothSidesCards.filter(
    (c: { heat: string }) => c.heat === "chill",
  );
  const left = chill[7].id;
  const room: any = {
    current_game: "bothsides",
    intensity: "chill",
    deep: false,
    used_cards: [],
  };
  await drawConnection(
    fakeClient(
      chill
        .map((c: { id: string }) => c.id)
        .filter((id: string) => id !== left),
    ),
    room,
    pair,
  );
  expect(room.current_card.id).toBe(left);
  // Once everything is seen the deck is exhausted rather than repeating.
  const spent: any = {
    current_game: "bothsides",
    intensity: "chill",
    deep: false,
    used_cards: [],
  };
  expect(
    await drawConnection(
      fakeClient(bothSidesCards.map((c: { id: string }) => c.id)),
      spent,
      pair,
    ),
  ).toBe(false);
});

test("the original 600 cards never change or move, so every account's played-card history stays valid", () => {
  // New cards are only ever appended after these. If this fails, an ID, a text
  // or the order of an existing card changed: undo that, add new cards instead.
  const original = { chill: 220, bold: 200, afterdark: 180 };
  const fingerprints = {
    chill: "cff1556bbe5e4baacff0a9f022734135757f46db0f23b706d7209d67cea7e801",
    bold: "2e6238bf98aef521b72258213c132757e580aa3cb07702ccaaadfdde5bc90397",
    afterdark:
      "7830a0324d7eb066929d04277962d94c715cce005dd43be8c4eedaf4a4e771d2",
  };
  for (const [heat, count] of Object.entries(original)) {
    const first = bothSidesCards
      .filter((c: { heat: string }) => c.heat === heat)
      .slice(0, count)
      .map(
        (c: {
          id: string;
          text: string;
          options: string[];
          followUp: string;
        }) => [c.id, c.text, c.options, c.followUp],
      );
    expect(first).toHaveLength(count);
    expect(
      createHash("sha256").update(JSON.stringify(first)).digest("hex"),
      heat,
    ).toBe(fingerprints[heat as keyof typeof fingerprints]);
  }
});
