import { test, expect } from "@playwright/test";
import { moodAfterReveal } from "../server/companion/style.mjs";
test("public round results change room-local mood without judging passes or other players", () => {
  let state = {
    mood: { energy: 0, warmth: 0, playfulness: 0, annoyance: 0 },
    misses: 0,
  };
  for (let i = 0; i < 3; i++)
    state = moodAfterReveal(
      state.mood,
      { guessers: [{ id: "ai", right: false }] },
      "ai",
      state.misses,
    );
  expect(state.misses).toBe(3);
  expect(state.mood.annoyance).toBeCloseTo(0.3);
  expect(
    moodAfterReveal(state.mood, { passed: true }, "ai", state.misses),
  ).toEqual(state);
  const won = moodAfterReveal(
    state.mood,
    { melds: [{ ids: ["ai", "human"] }] },
    "ai",
    state.misses,
  );
  expect(won.misses).toBe(0);
  expect(won.mood.annoyance).toBeLessThan(state.mood.annoyance);
  const others = moodAfterReveal(
    state.mood,
    { guessers: [{ id: "human", right: false }] },
    "ai",
    state.misses,
  );
  expect(others).toEqual(state);
});
