import { test, expect } from "@playwright/test";
import { projectChoices, validateOnlineAnswer } from "../server/online-api.mjs";

test("online choices are only exposed after every required account responds", () => {
  const members = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const room = {
    current_game: "rather",
    current_card: { id: "card" },
    turn_index: 0,
  };
  const answers = [
    { profile_id: "a", answer: { type: "choice", value: 0 } },
    { profile_id: "b", answer: { type: "choice", value: 1 } },
  ];
  expect(projectChoices(room, members, answers, "c")).toEqual({
    complete: false,
    responded: ["a", "b"],
    yourAnswer: null,
    choices: [],
  });
  expect(projectChoices(room, members, answers, "b").yourAnswer.value).toBe(1);
  answers.push({ profile_id: "c", answer: { type: "pass" } });
  expect(projectChoices(room, members, answers, "a").choices).toHaveLength(3);
});
test("truth reveals only the selected account’s turn, and answers reject unknown choices", () => {
  const members = [{ id: "a" }, { id: "b" }];
  const room = {
    current_game: "truth",
    current_card: { id: "card" },
    turn_index: 1,
  };
  expect(
    projectChoices(
      room,
      members,
      [{ profile_id: "a", answer: { type: "done" } }],
      "b",
    ).complete,
  ).toBe(false);
  expect(
    projectChoices(
      room,
      members,
      [{ profile_id: "b", answer: { type: "done" } }],
      "a",
    ).complete,
  ).toBe(true);
  expect(() =>
    validateOnlineAnswer("likely", { value: "outside-account" }, members),
  ).toThrow();
  expect(() => validateOnlineAnswer("rather", { value: 2 }, members)).toThrow();
  expect(() =>
    validateOnlineAnswer("never", { value: "anything" }, members),
  ).toThrow();
  expect(() =>
    validateOnlineAnswer(
      "truth",
      { type: "done", text: "x".repeat(501) },
      members,
    ),
  ).toThrow();
  expect(
    validateOnlineAnswer("truth", { type: "done", text: " A story " }, members),
  ).toEqual({ type: "done", text: "A story" });
});
