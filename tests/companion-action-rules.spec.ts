import { test, expect } from "@playwright/test";
import {
  isCompanionProfile,
  COMPANION_KEYS,
} from "../server/product-common.mjs";
import {
  performAction,
  projectChoices,
  validateOnlineAnswer,
} from "../server/online-api.mjs";
import { pairHistory } from "../server/pair-draw.mjs";
import { event } from "../server/product-metrics.mjs";
import { recordAnswerGame } from "../server/product-common.mjs";
import { messageQuote, messageMentions } from "../server/chat-metadata.mjs";

const humanId = "00000000-0000-4000-8000-000000000001";
const aiId = "00000000-0000-4000-8000-000000000002";
const ai = {
  id: aiId,
  auth_user_id: null,
  is_companion: true,
  companion_key: "tobi",
  adult_confirmed_at: "2026-12-05",
  display_name: "Tobi",
};
const members = [
  { id: humanId, name: "Maya", seat: 0 },
  { id: aiId, name: "Tobi", seat: 1, isCompanion: true, companionKey: "tobi" },
];
const room = {
  id: "00000000-0000-4000-8000-000000000009",
  host_profile_id: humanId,
  status: "playing",
  current_game: "truth",
  current_card: null,
  round_number: 1,
  turn_index: 0,
  experience_version: 3,
  extras: {},
  max_rounds: 8,
};
const c = { query: async () => ({ rows: [] }) };

test("only a seeded, null-auth companion identity is eligible", () => {
  expect(COMPANION_KEYS).toHaveLength(5);
  expect(isCompanionProfile(ai)).toBe(true);
  expect(isCompanionProfile({ ...ai, companion_key: "invented-player" })).toBe(
    false,
  );
  expect(isCompanionProfile({ ...ai, auth_user_id: humanId })).toBe(false);
  expect(isCompanionProfile({ ...ai, is_companion: false })).toBe(false);
  expect(isCompanionProfile({ id: aiId, auth_user_id: null })).toBe(false);
});

test("companions cannot use host controls or impersonate a seated account", async () => {
  for (const action of [
    "start",
    "next",
    "skip",
    "continue",
    "finish-early",
    "create",
    "join",
    "leave",
    "rate-night",
  ])
    await expect(
      performAction(c, structuredClone(room), members, ai, action, {}),
    ).rejects.toMatchObject({ status: 403 });
  await expect(
    performAction(
      c,
      structuredClone(room),
      members,
      { ...ai, id: "not-a-member" },
      "answer",
      { round: 1, answer: { type: "pass" } },
    ),
  ).rejects.toMatchObject({ status: 403 });
});

test("the shared action validator rejects a companion acting out of turn", async () => {
  await expect(
    performAction(c, structuredClone(room), members, ai, "choose", {
      round: 1,
      kind: "truth",
    }),
  ).rejects.toMatchObject({ status: 403 });
});

test("Hot Takes uses the real validator and hides either player's choice until both answer", () => {
  const answer = validateOnlineAnswer(
    "takes",
    { type: "choice", value: 2 },
    members,
  );
  expect(answer).toEqual({ type: "choice", value: 2 });
  expect(() =>
    validateOnlineAnswer("takes", { type: "choice", value: 7 }, members),
  ).toThrow();
  const state = {
    ...room,
    current_game: "takes",
    current_card: { id: "takes-test", options: ["A", "B", "C", "D"] },
  };
  expect(
    projectChoices(state, members, [{ profile_id: humanId, answer }], aiId)
      .choices,
  ).toEqual([]);
  expect(
    projectChoices(state, members, [{ profile_id: aiId, answer }], humanId)
      .choices,
  ).toEqual([]);
  expect(
    projectChoices(
      state,
      members,
      [
        { profile_id: aiId, answer },
        { profile_id: humanId, answer },
      ],
      humanId,
    ).complete,
  ).toBe(true);
});

test("AI identity survives canonical message quotes and mentions", () => {
  const quote = messageQuote({
    id: "m",
    authorId: aiId,
    author: "Tobi",
    authorIsCompanion: true,
    authorCompanionKey: "tobi",
    type: "text",
    text: "Good round.",
  });
  expect(quote).toMatchObject({
    authorIsCompanion: true,
    authorCompanionKey: "tobi",
  });
  expect(messageMentions([aiId], members)).toEqual([
    { id: aiId, name: "Tobi", isCompanion: true, companionKey: "tobi" },
  ]);
});

test("a shared persona cannot make another player's cards look previously seen", async () => {
  const client = {
    query: async (sql: string, args: any[]) => ({
      rows: sql.includes("UNION ALL")
        ? args[0].flatMap((id: string) =>
            id === aiId
              ? [{ card_id: "someone-elses-card", at: "2026-12-01" }]
              : [{ card_id: "my-card", at: "2026-12-01" }],
          )
        : [],
    }),
  };
  const history = await pairHistory(client, members);
  expect(history.ids).toEqual([humanId, aiId]);
  expect(history.humanIds).toEqual([humanId]);
  expect(history.seen.has("my-card")).toBe(true);
  expect(history.seen.has("someone-elses-card")).toBe(false);
});

test("an AI profile cannot acquire a human activation cohort or product event", async () => {
  const writes: string[] = [];
  const client = {
    query: async (sql: string) => {
      writes.push(sql);
      return { rows: [] };
    },
  };
  await event(client, "qualifying_round", "night:round:bot", aiId);
  expect(writes.some((sql) => sql.includes("INSERT"))).toBe(false);
});

test("answer mode tagging remains optional before migration 018", async () => {
  const oldWrites: string[] = [];
  await recordAnswerGame(
    {
      query: async (sql: string) => {
        oldWrites.push(sql);
        return { rows: [] };
      },
    },
    room,
    humanId,
  );
  expect(oldWrites).toHaveLength(1);
  const args: any[] = [];
  await recordAnswerGame(
    {
      query: async (sql: string, values: any[]) => {
        if (sql.startsWith("UPDATE")) args.push(values);
        return { rows: [{ exists: 1 }] };
      },
    },
    { ...room, current_game: "takes" },
    humanId,
  );
  expect(args).toEqual([[room.id, 1, humanId, "takes"]]);
});
