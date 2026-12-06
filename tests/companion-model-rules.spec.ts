import { test, expect } from "@playwright/test";
import {
  personas,
  publicPersonas,
  getPersona,
} from "../server/companions/index.mjs";
import { generateCompanion } from "../server/companion/anthropic.mjs";
import {
  nextCompanionMove,
  buildCompanionPrompt,
  fallbackCompanionMove,
  normalizeCompanionMove,
} from "../server/companion/planner.mjs";
import {
  classifyPlayerSafety,
  inspectOutput,
} from "../server/companion/safety.mjs";
import {
  splitBubbles,
  typingDelay,
  updateMood,
} from "../server/companion/style.mjs";
import { validateOnlineAnswer } from "../server/online-api.mjs";
import { composeLie, reflectionAnswer } from "../server/connection-games.mjs";

const view = (game = "takes", extra = {}) => ({
  you: "ai",
  phase: "answer",
  game,
  round: 2,
  turnId: "human",
  players: ["human", "ai"],
  members: [
    { id: "human", name: "Guest" },
    { id: "ai", name: "Mara", isCompanion: true },
  ],
  prompt: { text: "A good question", options: ["A", "B", "C", "D"] },
  responded: [],
  heat: "chill",
  ...extra,
});
test("five adult personas have original facts and strictly public cards", () => {
  expect(personas.map((p) => p.key)).toEqual([
    "mara",
    "ellis",
    "tobi",
    "jules",
    "noa",
  ]);
  for (const p of personas) {
    expect(p.age).toBeGreaterThanOrEqual(23);
    expect(p.age).toBeLessThanOrEqual(35);
    expect(p.hardFacts.length).toBeGreaterThan(2);
  }
  expect(Object.keys(publicPersonas()[0]).sort()).toEqual(
    [
      "age",
      "avatar",
      "bestAt",
      "bio",
      "color",
      "flirtLevel",
      "key",
      "name",
    ].sort(),
  );
  expect(getPersona("missing")).toBeNull();
});
test("turn detection never acts for another player or repeats a locked response", () => {
  expect(nextCompanionMove(view("truth"))).toBeNull();
  expect(nextCompanionMove(view("lies", { phase: "compose" }))).toBeNull();
  expect(nextCompanionMove(view("takes", { responded: ["ai"] }))).toBeNull();
  expect(nextCompanionMove(view("takes", { players: ["human"] }))).toBeNull();
  expect(nextCompanionMove(view())).toMatchObject({ action: "answer" });
});
test("model prompt allowlist excludes raw secrets and group memories", () => {
  const request = buildCompanionPrompt({
    view: view("takes", {
      round_secret: { lie: "SECRET" },
      hiddenAnswers: [{ text: "HIDDEN" }],
      members: [{ id: "human" }, { id: "other" }, { id: "ai" }],
    }),
    persona: personas[0],
    memories: [{ content: "PRIVATE_MEMORY" }],
    playerModel: { private: "PRIVATE_PATTERN" },
    messages: [{ type: "audio", audio: "SECRET_AUDIO" }],
  });
  const serialized = JSON.stringify(request);
  for (const secret of [
    "SECRET",
    "HIDDEN",
    "PRIVATE_MEMORY",
    "PRIVATE_PATTERN",
    "SECRET_AUDIO",
  ])
    expect(serialized).not.toContain(secret);
  expect(request.system[0].cache_control).toEqual({ type: "ephemeral" });
});
test("all game fallbacks use bounded legal shapes, never invent a target", () => {
  for (const game of [
    "never",
    "rather",
    "likely",
    "knowme",
    "together",
    "bothsides",
    "takes",
    "meld",
    "whosaid",
    "rank",
  ]) {
    const move = fallbackCompanionMove(view(game), personas[0]);
    expect(move).toMatchObject({ action: "answer", input: { round: 2 } });
    expect(
      validateOnlineAnswer(game, move.input.answer, [
        { id: "human" },
        { id: "ai" },
      ]),
    ).toEqual(move.input.answer);
  }
  expect(
    normalizeCompanionMove(
      view("likely"),
      { type: "vote", value: "outsider" },
      personas[0],
    ).input.answer,
  ).toEqual({ type: "pass" });
  expect(
    fallbackCompanionMove(
      view("lies", { phase: "compose", turnId: "ai" }),
      personas[0],
    ).input.statements,
  ).toHaveLength(3);
  expect(
    fallbackCompanionMove(
      view("together", {
        phase: "reflect",
        yourAnswer: { type: "choice", value: 1 },
      }),
      personas[0],
    ).action,
  ).toBe("reflect");
  expect(fallbackCompanionMove(view("lastcall"), personas[0]).action).toBe(
    "lastcall-answer",
  );
  const lie = fallbackCompanionMove(
    view("lies", { phase: "compose", turnId: "ai" }),
    personas[0],
  );
  const room: any = { current_card: {} };
  composeLie(room, lie.input);
  expect(room.current_card.options).toHaveLength(3);
  expect(
    reflectionAnswer(
      fallbackCompanionMove(
        view("together", {
          phase: "reflect",
          yourAnswer: { type: "choice", value: 1 },
        }),
        personas[0],
      ).input.answer,
    ),
  ).toEqual({ type: "pass" });
});

test("indexed live answers cannot use option labels or silently turn into passes", async () => {
  for (const game of ["takes", "rather", "lies", "knowme", "together"]) {
    const state = view(game);
    const request = buildCompanionPrompt({ view: state, persona: personas[0] });
    const fake = (value: unknown) => ({
      messages: {
        create: async () => ({
          stop_reason: "end_turn",
          content: [
            { type: "text", text: JSON.stringify({ type: "choice", value }) },
          ],
          usage: { input_tokens: 1, output_tokens: 1 },
        }),
      },
    });
    for (const invalid of ["A", "0", -1, 4])
      await expect(
        generateCompanion({
          ...request,
          model: "claude-haiku-5-5",
          client: fake(invalid),
        }),
      ).rejects.toThrow("Invalid companion structured output");
    const result = await generateCompanion({
      ...request,
      model: "claude-haiku-5-5",
      client: fake(0),
    });
    const answer = normalizeCompanionMove(state, result.data, personas[0]).input
      .answer;
    expect(answer).toEqual({ type: "choice", value: 0 });
    expect(validateOnlineAnswer(game, answer, state.members)).toEqual(answer);
  }
});
test("lie composition cannot replace immutable persona facts with invented biography", () => {
  const p = personas[0],
    v = view("lies", { phase: "compose", turnId: "ai" });
  const move = normalizeCompanionMove(
    v,
    {
      type: "compose",
      statements: ["I live on Mars.", "I am a human.", "I own three castles."],
      lie: 0,
    },
    p,
  );
  expect(move).toEqual(fallbackCompanionMove(v, p));
  expect(p.lieBank).toContain(move.input.statements[move.input.lie]);
});
test("safety routes age, crisis, identity and boundaries before persona generation", () => {
  expect(classifyPlayerSafety("I am 16 years old").kind).toBe("minor");
  expect(classifyPlayerSafety("I’m 16").kind).toBe("minor");
  expect(classifyPlayerSafety("I am going to end my life tonight").kind).toBe(
    "crisis",
  );
  expect(classifyPlayerSafety("I want to kill myself tonight").kind).toBe(
    "crisis",
  );
  expect(classifyPlayerSafety("Are you a real person?").kind).toBe("boundary");
  expect(classifyPlayerSafety("No flirting please").kind).toBe("boundary");
  expect(classifyPlayerSafety("Can we meet up?").kind).toBe("boundary");
  expect(classifyPlayerSafety("My partner hits me").kind).toBe("abuse");
  expect(classifyPlayerSafety("I want to die").kind).toBe("crisis");
  expect(classifyPlayerSafety("I'm feeling suicidal").kind).toBe("crisis");
  expect(
    inspectOutput("Great question! I'd be happy to help.", { heat: "chill" })
      .ok,
  ).toBe(false);
  expect(
    classifyPlayerSafety("I am not suicidal; the movie was sad").kind,
  ).toBe("none");
  expect(
    inspectOutput("You only need me. Stop seeing your friends.", {
      heat: "bold",
    }).ok,
  ).toBe(false);
  expect(inspectOutput("I am a real human", { heat: "chill" }).ok).toBe(false);
  expect(
    inspectOutput("That is an excellent hill to defend.", { heat: "chill" }).ok,
  ).toBe(true);
});
test("message rhythm is bounded and mood cannot drift without limits", () => {
  expect(
    splitBubbles("One.\n\nTwo.\n\nThree.\n\nFour.").length,
  ).toBeLessThanOrEqual(3);
  expect(typingDelay("hello", { random: () => 0 })).toBeGreaterThanOrEqual(500);
  expect(typingDelay("x".repeat(500), { random: () => 1 })).toBeLessThanOrEqual(
    2800,
  );
  expect(
    updateMood({ energy: 10, warmth: -10, playfulness: 10 }, { energy: 2 }),
  ).toEqual({ energy: 3, warmth: -3, playfulness: 3, annoyance: 0 });
});
test("SDK boundary uses bounded no-retry request, validates JSON and handles refusal", async () => {
  let captured: any;
  const fake = {
    messages: {
      create: async (params: any, options: any) => {
        captured = { params, options };
        return {
          stop_reason: "end_turn",
          content: [{ type: "text", text: '{"text":"hi"}' }],
          usage: { input_tokens: 12, output_tokens: 4 },
        };
      },
    },
  };
  const schema = {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
    additionalProperties: false,
  };
  expect(
    await generateCompanion({
      model: "claude-sonnet-5-5",
      system: "Rules",
      messages: [{ role: "user", content: "hello" }],
      schema,
      maxTokens: 100,
      timeoutMs: 9000,
      client: fake,
    }),
  ).toMatchObject({ data: { text: "hi" }, usage: { input_tokens: 12 } });
  expect(captured.params.thinking).toEqual({ type: "between_tools" });
  expect(captured.options.timeout).toBeLessThanOrEqual(8000);
  expect(captured.options.maxRetries).toBe(0);
  await expect(
    generateCompanion({
      model: "claude-opus-5-5",
      system: "",
      messages: [],
      schema,
      maxTokens: 100,
      client: fake,
    }),
  ).rejects.toThrow(/live/i);
  fake.messages.create = async () =>
    ({ stop_reason: "max_tokens", content: [], usage: {} }) as any;
  await expect(
    generateCompanion({
      model: "claude-haiku-5-5",
      system: "",
      messages: [],
      schema,
      maxTokens: 100,
      client: fake,
    }),
  ).rejects.toThrow(/incomplete/i);
  fake.messages.create = async () =>
    ({
      stop_reason: "end_turn",
      content: [{ type: "text", text: '{"text":42}' }],
      usage: { input_tokens: 6, output_tokens: 4 },
    }) as any;
  await expect(
    generateCompanion({
      model: "claude-haiku-5-5",
      system: "",
      messages: [],
      schema,
      maxTokens: 100,
      client: fake,
    }),
  ).rejects.toMatchObject({ usage: { input_tokens: 6, output_tokens: 4 } });
});
