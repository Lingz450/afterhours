import { test, expect } from "@playwright/test";
import {
  jobStillValid,
  jobKeyFor,
  publicRoomContext,
  bubbleId,
} from "../server/companion/engine.mjs";
import {
  memoryCanCommit,
  sanitizeMemory,
} from "../server/companion/memory.mjs";

test("continued nights, removed companions and stale rounds cannot receive an old completion", () => {
  const job = {
    night_id: "night1",
    round_number: 3,
    companion_id: "ai",
    kind: "answer",
    payload: { cardId: "card1" },
  };
  const room = {
    night_id: "night1",
    round_number: 3,
    status: "playing",
    current_card: { id: "card1" },
  };
  expect(
    jobStillValid(job, room, [
      { id: "human" },
      { id: "ai", isCompanion: true },
    ]),
  ).toBe(true);
  expect(
    jobStillValid(job, { ...room, night_id: "night2" }, [{ id: "ai" }]),
  ).toBe(false);
  expect(jobStillValid(job, { ...room, round_number: 4 }, [{ id: "ai" }])).toBe(
    false,
  );
  expect(jobStillValid(job, room, [{ id: "human" }])).toBe(false);
});
test("queue identities include night and memory generation, so retries deduplicate but forget creates fresh work", () => {
  const base = { night_id: "n", round_number: 1, current_card: { id: "c" } };
  expect(jobKeyFor(base, "ai", "answer", "0")).toBe(
    jobKeyFor(base, "ai", "answer", "0"),
  );
  expect(jobKeyFor(base, "ai", "answer", "0")).not.toBe(
    jobKeyFor({ ...base, night_id: "next" }, "ai", "answer", "0"),
  );
  expect(jobKeyFor(base, "ai", "answer", "0")).not.toBe(
    jobKeyFor(base, "ai", "answer", "1"),
  );
});
test("model context excludes photos, emails, raw answers and secret writer identities", () => {
  const view = {
    you: "ai",
    phase: "answer",
    game: "knowme",
    prompt: { text: "An afternoon?", options: ["a", "b"] },
    choices: [],
    messages: [{ type: "text", authorId: "h", text: "hello" }],
    members: [
      { id: "h", name: "Maya", photo: "PRIVATE_PHOTO", email: "PRIVATE_EMAIL" },
    ],
    round_secret: { lie: "PRIVATE_SECRET" },
    allAnswers: [{ text: "PRIVATE_ANSWER" }],
  };
  const text = JSON.stringify(publicRoomContext(view));
  expect(text).toContain("hello");
  for (const secret of [
    "PRIVATE_PHOTO",
    "PRIVATE_EMAIL",
    "PRIVATE_SECRET",
    "PRIVATE_ANSWER",
  ])
    expect(text).not.toContain(secret);
});
test("an off switch, deletion, block or stale generation prevents memory resurrection", () => {
  const enabled = {
    memory_enabled: true,
    memory_generation: 4,
    blocked_at: null,
  };
  expect(memoryCanCommit(enabled, 4)).toBe(true);
  expect(memoryCanCommit(enabled, 3)).toBe(false);
  expect(memoryCanCommit({ ...enabled, memory_enabled: false }, 4)).toBe(false);
  expect(memoryCanCommit({ ...enabled, blocked_at: new Date() }, 4)).toBe(
    false,
  );
  expect(memoryCanCommit(null, 4)).toBe(false);
});
test("extracted memory is bounded and never stores contact details or explicit crisis notes", () => {
  expect(
    sanitizeMemory({
      kind: "preference",
      content: "Prefers quiet weekends.",
      importance: 3,
    }),
  ).toEqual({
    kind: "preference",
    content: "Prefers quiet weekends.",
    importance: 3,
  });
  expect(
    sanitizeMemory({
      kind: "fact",
      content: "Call me on +2348012345678",
      importance: 5,
    }),
  ).toBeNull();
  expect(
    sanitizeMemory({
      kind: "fact",
      content: "My password is SECRET",
      importance: 5,
    }),
  ).toBeNull();
});

test("a human joining invalidates an in-flight reply that could contain pair memories", () => {
  const room = {
    night_id: "n",
    round_number: 1,
    status: "playing",
    current_card: { id: "c" },
  };
  const job = {
    night_id: "n",
    round_number: 1,
    companion_id: "ai",
    kind: "chat",
    payload: { cardId: "c", versions: { h: 0 } },
  };
  expect(
    jobStillValid(job, room, [{ id: "h" }, { id: "ai", isCompanion: true }]),
  ).toBe(true);
  expect(
    jobStillValid(job, room, [
      { id: "h" },
      { id: "friend" },
      { id: "ai", isCompanion: true },
    ]),
  ).toBe(false);
});
test("missing answers stay missing and separate chat bubbles have distinct retry-stable IDs", () => {
  expect(publicRoomContext({ yourAnswer: null }).yourAnswer).toBeNull();
  expect(bubbleId("job", 0)).toBe(bubbleId("job", 0));
  expect(bubbleId("job", 0)).not.toBe(bubbleId("job", 1));
});
