import { test, expect } from "@playwright/test";
import { prompts, heatRank, type Kind } from "../src/data/prompts";
import {
  advanceSession,
  createSession,
  defaultConfig,
  fingerprint,
  pickPrompt,
  revealRound,
  validatePlayers,
  voteResults,
} from "../src/lib/game";
import { isSession, isPrompt } from "../src/lib/storage";

test("all 1620 cards have unique IDs, unique text, valid options, and safe lengths", () => {
  expect(prompts).toHaveLength(1620);
  expect(prompts.filter((p) => p.deep)).toHaveLength(790);
  expect(prompts.filter((p) => p.adult)).toHaveLength(850);
  expect(new Set(prompts.map((p) => p.id)).size).toBe(prompts.length);
  expect(new Set(prompts.map(fingerprint)).size).toBe(prompts.length);
  prompts.forEach((p) => expect(isPrompt(p), p.id).toBe(true));
});

test("a pack exhausts without repeats and never silently recycles", () => {
  const used: string[] = [];
  const kind: Kind = "rather";
  const expected = prompts.filter(
    (p) => p.kind === kind && p.heat === "chill",
  ).length;
  for (let i = 0; i < expected; i++) {
    const card = pickPrompt(kind, "chill", used);
    expect(card).not.toBeNull();
    expect(used).not.toContain(card!.id);
    used.push(card!.id);
  }
  expect(pickPrompt(kind, "chill", used)).toBeNull();
});

test("heat and Go deeper filters hold across all card types", () => {
  for (const kind of ["truth", "dare", "never", "likely", "rather"] as Kind[]) {
    const used: string[] = [];
    for (let i = 0; i < 12; i++) {
      const card = pickPrompt(kind, "bold", used, [], Math.random, true)!;
      expect(card.deep).toBe(true);
      expect(heatRank[card.heat]).toBeLessThanOrEqual(1);
      used.push(card.id);
    }
  }
});

test("After dark prioritizes the adult pack while Chill keeps it out", () => {
  const used: string[] = [];
  for (let i = 0; i < 24; i++) {
    const p = pickPrompt("truth", "afterdark", used, [], () => 0)!;
    expect(p.adult).toBe(true);
    used.push(p.id);
  }
  expect(pickPrompt("truth", "chill", [])?.adult).not.toBe(true);
});

test("history carries over between games, including cards passed without revealing", () => {
  let history: string[] = [];
  const found = new Set<string>();
  for (let game = 0; game < 4; game++) {
    let session = createSession(
      { ...defaultConfig, players: ["Ada", "Tobi"], mode: "never" },
      [],
      history,
    );
    while (!session.finished) {
      const card = session.current.prompt!;
      expect(found.has(card.id)).toBe(false);
      found.add(card.id);
      session = advanceSession(session, true);
    }
    history = session.used;
  }
  expect(found.size).toBe(32);
});

test("mixed games exclude Most Likely To with two people; rounds finish accurately", () => {
  let session = createSession({
    ...defaultConfig,
    players: ["Ada", "Tobi"],
    mode: "mix",
    rounds: 24,
  });
  expect(session.order).not.toContain("likely");
  for (let i = 0; i < 24; i++) {
    session = revealRound(
      session,
      session.current.game === "truth" ? "truth" : undefined,
    );
    session = advanceSession(session, i % 3 === 0);
  }
  expect(session.finished).toBe(true);
  expect(session.completed).toBe(16);
  expect(session.skipped).toBe(8);
});

test("deep-deck exhaustion is explicit and mixed mode skips depleted decks", () => {
  const used = prompts.filter((p) => p.kind === "never").map((p) => p.id);
  const single = createSession(
    { ...defaultConfig, players: ["Ada", "Tobi"], mode: "never" },
    [],
    used,
  );
  expect(single.finished).toBe(true);
  expect(single.exhausted).toBe(true);
  const mixed = createSession(
    { ...defaultConfig, players: ["Ada", "Tobi"], mode: "mix" },
    [],
    used,
  );
  expect(mixed.order).not.toContain("never");
  expect(mixed.finished).toBe(false);
});

test("custom variants cannot repeat a played original under a different ID", () => {
  const original = prompts.find(
    (p) => p.kind === "truth" && p.heat === "chill",
  )!;
  const custom = {
    ...original,
    id: "custom-test",
    text: original.text.toUpperCase().replace("?", "!!!"),
  };
  const used = prompts
    .filter((p) => p.kind === "truth" && p.heat === "chill")
    .map((p) => p.id);
  expect(pickPrompt("truth", "chill", used, [custom])).toBeNull();
});

test("names, participation limits, abstentions, and stored sessions validate correctly", () => {
  expect(validatePlayers(["Ada", "ada"], "truth")).toMatch(/different name/);
  expect(validatePlayers(["Ada", "Tobi"], "likely")).toMatch(/3 players/);
  expect(validatePlayers(["Ada", "Tobi"], "truth")).toBeNull();
  expect(voteResults(["Ada", null, "Tobi", "Ada"])).toEqual([
    { value: "Ada", count: 2 },
    { value: "Tobi", count: 1 },
  ]);
  const session = createSession({ ...defaultConfig, players: ["Ada", "Tobi"] });
  expect(isSession(JSON.parse(JSON.stringify(session)))).toBe(true);
  expect(isSession({ ...session, round: 900 })).toBe(false);
  expect(
    isSession({ ...session, current: { ...session.current, game: "bad" } }),
  ).toBe(false);
});
