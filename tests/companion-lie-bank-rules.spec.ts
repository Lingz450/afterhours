import { test, expect } from "@playwright/test";
import { personas } from "../server/companions/index.mjs";
import {
  fallbackCompanionMove,
  normalizeCompanionMove,
} from "../server/companion/planner.mjs";
import { composeLie } from "../server/connection-games.mjs";
const view = (round = 1) => ({
  you: "ai",
  turnId: "ai",
  players: ["human", "ai"],
  phase: "compose",
  game: "lies",
  heat: "chill",
  round,
});
test("each persona varies canonical compositions deterministically across rounds", () => {
  for (const p of personas) {
    expect(p.truthBank.length).toBeGreaterThanOrEqual(6);
    expect(p.lieBank.length).toBeGreaterThanOrEqual(3);
    const compositions = [];
    for (let round = 1; round <= 8; round++) {
      const move = fallbackCompanionMove(view(round), p);
      expect(move).toEqual(fallbackCompanionMove(view(round), p));
      expect(
        move.input.statements.filter((s) => p.truthBank.includes(s)),
      ).toHaveLength(2);
      expect(
        move.input.statements.filter((s) => p.lieBank.includes(s)),
      ).toHaveLength(1);
      expect(p.lieBank).toContain(move.input.statements[move.input.lie]);
      const room: any = { current_card: {} };
      composeLie(room, move.input);
      expect(room.current_card.options).toHaveLength(3);
      compositions.push(JSON.stringify(move.input.statements));
    }
    expect(new Set(compositions).size).toBeGreaterThanOrEqual(4);
  }
});
test("new bank combinations and old compositions remain valid in any order, with exactly one correctly marked lie", () => {
  for (const p of personas) {
    const v = view(3);
    const original = {
      type: "compose",
      statements: [...p.truths, p.lie],
      lie: 2,
    };
    expect(normalizeCompanionMove(v, original, p).input.statements).toEqual(
      original.statements,
    );
    const newer = {
      type: "compose",
      statements: [p.lieBank[1], p.truthBank[4], p.truthBank[2]],
      lie: 0,
    };
    expect(normalizeCompanionMove(v, newer, p).input.statements).toEqual(
      newer.statements,
    );
    const fallback = fallbackCompanionMove(v, p);
    expect(normalizeCompanionMove(v, { ...newer, lie: 1 }, p)).toEqual(
      fallback,
    );
    expect(
      normalizeCompanionMove(
        v,
        {
          type: "compose",
          statements: [p.truthBank[0], p.lieBank[0], p.lieBank[1]],
          lie: 1,
        },
        p,
      ),
    ).toEqual(fallback);
    expect(
      normalizeCompanionMove(
        v,
        {
          type: "compose",
          statements: [
            p.truthBank[0],
            p.truthBank[1],
            "I own a castle on Mars.",
          ],
          lie: 2,
        },
        p,
      ),
    ).toEqual(fallback);
  }
});
