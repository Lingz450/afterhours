import { test, expect } from "@playwright/test";
import { connectionCards } from "../server/connection-cards.mjs";
import { projectChoices, validateOnlineAnswer } from "../server/online-api.mjs";

test("new question cards have stable unique identities and enough safe choices for a full night", () => {
  expect(connectionCards).toHaveLength(300);
  expect(new Set(connectionCards.map((c) => c.id)).size).toBe(300);
  expect(new Set(connectionCards.map((c) => c.text)).size).toBe(300);
  for (const kind of ["knowme", "together"])
    expect(
      connectionCards.filter((c) => c.kind === kind && c.heat === "chill")
        .length,
    ).toBeGreaterThanOrEqual(60);
  for (const c of connectionCards) {
    expect(c.text.length).toBeLessThan(240);
    expect(c.options).toHaveLength(4);
    expect(new Set(c.options).size).toBe(4);
    expect(c.options.every((s) => s.trim().length > 0 && s.length < 150)).toBe(
      true,
    );
    expect(c.followUp.length).toBeGreaterThan(10);
  }
});
test("lie secrets and written reflections are absent until their reveal conditions are met", () => {
  const members = [{ id: "a" }, { id: "b" }];
  const lie = {
    current_game: "lies",
    current_card: { options: ["a", "b", "c"] },
    round_secret: { lie: 2, fingerprint: "SECRET" },
    turn_index: 0,
  };
  const waiting = projectChoices(lie, members, [], "b");
  expect(waiting.outcome).toBeNull();
  expect(JSON.stringify(waiting)).not.toContain("SECRET");
  expect(
    projectChoices(
      lie,
      members,
      [{ profile_id: "b", answer: { type: "choice", value: 2 } }],
      "a",
    ).outcome,
  ).toMatchObject({ correctIndex: 2, guessedRight: true });
  const together = {
    current_game: "together",
    current_card: { options: ["a", "b", "c", "d"] },
    turn_index: 0,
  };
  const partial = [
    {
      profile_id: "a",
      answer: { type: "choice", value: 1 },
      reflection: { type: "done", text: "PRIVATE REFLECTION" },
    },
    { profile_id: "b", answer: { type: "choice", value: 1 } },
  ];
  const guest = projectChoices(together, members, partial, "b");
  expect(guest.choices).toHaveLength(2);
  expect(guest.complete).toBe(false);
  expect(guest.reflections).toEqual([]);
  expect(JSON.stringify(guest)).not.toContain("PRIVATE REFLECTION");
  expect(() =>
    validateOnlineAnswer("knowme", { type: "choice", value: 4 }, members),
  ).toThrow();
  expect(() =>
    validateOnlineAnswer("lies", { type: "choice", value: 3 }, members),
  ).toThrow();
});
