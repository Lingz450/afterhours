import { test, expect } from "@playwright/test";
import { companionProductMoves } from "../server/companion/product-moves.mjs";
import { assertRoomActor } from "../server/online-api.mjs";
const humanId = "00000000-0000-4000-8000-000000000001",
  aiId = "ae000000-0000-4000-8000-000000000001";
const members = [
  { id: humanId, name: "Maya" },
  { id: aiId, name: "Mara", isCompanion: true, companionKey: "mara" },
];
const view = {
  you: aiId,
  phase: "reveal",
  round: 2,
  heat: "chill",
  companionCeiling: "afterdark",
  members,
  players: [humanId, aiId],
  product: {},
};
const ai = {
  id: aiId,
  auth_user_id: null,
  is_companion: true,
  companion_key: "mara",
  adult_confirmed_at: new Date(),
};

test("AI participatory actions remain allowed while host controls remain forbidden", () => {
  const room = { status: "playing", host_profile_id: humanId };
  for (const action of ["mood-vote", "story-response", "reaction", "rematch"])
    expect(() => assertRoomActor(room, members, ai, action)).not.toThrow();
  for (const action of [
    "start",
    "next",
    "skip",
    "mood",
    "continue",
    "finish-early",
  ])
    expect(() => assertRoomActor(room, members, ai, action)).toThrow();
  expect(() =>
    assertRoomActor({ ...room, host_profile_id: aiId }, members, ai, "rematch"),
  ).toThrow();
});

test("a pending mood gets one yes within ceiling, a no above it, and a no on escalation after no-flirt", () => {
  const proposal = { id: "proposal", heat: "bold", deep: true, voted: false };
  expect(
    companionProductMoves({ ...view, product: { moodProposal: proposal } }),
  ).toEqual([
    {
      kind: "mood-vote",
      action: "mood-vote",
      input: { round: 2, proposalId: "proposal", yes: true },
      suffix: "proposal",
    },
  ]);
  expect(
    companionProductMoves({
      ...view,
      companionCeiling: "chill",
      product: { moodProposal: proposal },
    })[0].input.yes,
  ).toBe(false);
  expect(
    companionProductMoves(
      { ...view, product: { moodProposal: proposal } },
      { noFlirt: true },
    )[0].input.yes,
  ).toBe(false);
  expect(
    companionProductMoves(
      { ...view, heat: "bold", product: { moodProposal: proposal } },
      { noFlirt: true },
    )[0].input.yes,
  ).toBe(true);
  expect(
    companionProductMoves({
      ...view,
      product: { moodProposal: { ...proposal, voted: true } },
    }),
  ).toEqual([]);
});

test("AI acknowledges only its unresolved current-card story request and never offers unsupported voice", () => {
  const storyRequest = {
    id: "story",
    from: humanId,
    to: aiId,
    round: 2,
    resolved: false,
  };
  expect(companionProductMoves({ ...view, product: { storyRequest } })).toEqual(
    [
      {
        kind: "story-response",
        action: "story-response",
        input: { round: 2, id: "story", choice: "text" },
        suffix: "story",
      },
    ],
  );
  for (const changed of [{ to: humanId }, { round: 1 }, { resolved: true }])
    expect(
      companionProductMoves({
        ...view,
        product: { storyRequest: { ...storyRequest, ...changed } },
      }),
    ).toEqual([]);
});

test("rematch responds only to a human vote, retains the human's deck and does not initiate a new night", () => {
  const finished = { ...view, phase: "finished" },
    request = { votes: [humanId], plans: { [humanId]: "takes" } };
  expect(companionProductMoves(finished, { rematch: request })).toEqual([
    {
      kind: "rematch",
      action: "rematch",
      input: { yes: true, mode: "takes" },
      suffix: humanId + ":takes",
    },
  ]);
  for (const rematch of [
    null,
    { votes: [], plans: {} },
    { ...request, roomId: "already-open" },
    { votes: [humanId, aiId], plans: { [humanId]: "takes", [aiId]: "takes" } },
    { votes: [humanId], plans: { [humanId]: "whosaid" } },
  ])
    expect(companionProductMoves(finished, { rematch })).toEqual([]);
  expect(companionProductMoves(view, { rematch: request })).toEqual([]);
  expect(
    companionProductMoves(
      { ...finished, members: [...members, { id: "third-human" }] },
      { rematch: request },
    ),
  ).toEqual([]);
});

test("watching, closed or paused companions cannot queue product moves", () => {
  const product = {
    moodProposal: { id: "proposal", heat: "bold", deep: false, voted: false },
  };
  for (const changed of [
    { phase: "closed" },
    { phase: "waiting" },
    { players: [humanId] },
    { companion: { status: "paused" } },
    { you: humanId },
  ])
    expect(companionProductMoves({ ...view, product, ...changed })).toEqual([]);
});
