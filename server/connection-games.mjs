import { randomInt, randomUUID, createHash } from "node:crypto";
import { connectionCards as baseCards } from "./connection-cards.mjs";
import { bothSidesCards } from "./both-sides-cards.mjs";
import { onlineError as fail } from "./account-auth.mjs";
import { pairHistory, freshChoice, rememberPair } from "./pair-draw.mjs";
import drop from "../src/data/fresh-drop.json" with { type: "json" };

const connectionCards = [...baseCards, ...bothSidesCards];
export const connectionGames = ["lies", "knowme", "together", "bothsides"];

// Both Sides: each player answers twice on one card, as "self:other". The
// first digit is how they see themselves, the second is how they see their
// partner. The pair is one string so retries compare equal.
export const bothSidesValue = (value) =>
  typeof value === "string" && /^[0-3]:[0-3]$/.test(value);
const bothSidesPair = (answer) => {
  const [self, other] = String(answer?.value ?? "").split(":");
  return { self: Number(self), other: Number(other) };
};
// Older open tabs know nothing about this game. New clients send this header.
export const hasBothSides = (room) =>
  room.mode === "bothsides" ||
  (room.mode === "mix" && room.game_roster?.includes("bothsides"));
export const clientKnowsBothSides = (headers) =>
  headers["x-afterhours-games"] === "bothsides";
export const allGames = [
  "truth",
  "never",
  "likely",
  "rather",
  ...connectionGames,
];
const rank = { chill: 0, bold: 1, afterdark: 2 };
export function connectionProjection(room, members, answers, you) {
  const actor = members[room.turn_index % members.length]?.id;
  const expected =
    room.current_game === "lies"
      ? members.filter((m) => m.id !== actor).map((m) => m.id)
      : members.map((m) => m.id);
  const choicesComplete =
    Boolean(room.current_card?.skipped) ||
    (Boolean(room.current_card?.options) &&
      expected.length > 0 &&
      expected.every((id) => answers.some((a) => a.profile_id === id)));
  const passed =
    Boolean(room.current_card?.skipped) ||
    answers.some((a) => a.answer.type === "pass");
  const reflected = members.every((m) =>
    answers.some((a) => a.profile_id === m.id && a.reflection),
  );
  const complete =
    choicesComplete &&
    (room.current_game !== "together" || passed || reflected);
  const mine = answers.find((a) => a.profile_id === you);
  let outcome = null;
  if (choicesComplete) {
    outcome = { passed };
    if (!passed && room.current_game === "lies")
      outcome = {
        ...outcome,
        correctIndex: room.round_secret?.lie,
        guessedRight: answers[0]?.answer.value === room.round_secret?.lie,
      };
    if (!passed && room.current_game === "knowme")
      outcome = {
        ...outcome,
        guessedRight:
          answers.find((a) => a.profile_id === actor)?.answer.value ===
          answers.find((a) => a.profile_id !== actor)?.answer.value,
      };
    if (!passed && room.current_game === "together")
      outcome = {
        ...outcome,
        matched: answers[0]?.answer.value === answers[1]?.answer.value,
      };
    if (!passed && room.current_game === "bothsides" && members.length === 2) {
      const pick = (id) =>
        bothSidesPair(answers.find((a) => a.profile_id === id)?.answer);
      // For each person: what they said about themselves, and what their
      // partner said about them.
      const views = members.map((m, i) => {
        const self = pick(m.id).self;
        const seen = pick(members[1 - i].id).other;
        return { id: m.id, self, seen, same: self === seen };
      });
      outcome = {
        ...outcome,
        views,
        matches: views.filter((v) => v.same).length,
      };
    }
  }
  return {
    complete,
    choicesComplete,
    responded: answers.map((a) => a.profile_id),
    yourAnswer: mine?.answer ?? null,
    choices: choicesComplete
      ? answers.map((a) => ({ id: a.profile_id, answer: a.answer }))
      : [],
    outcome,
    yourReflection: mine?.reflection ?? null,
    reflectionResponded: answers
      .filter((a) => a.reflection)
      .map((a) => a.profile_id),
    reflections:
      choicesComplete && reflected
        ? answers.map((a) => ({ id: a.profile_id, answer: a.reflection }))
        : [],
  };
}
export async function drawConnection(c, room, members) {
  room.round_secret = null;
  if (room.current_game === "lies") {
    const themes =
      room.intensity === "afterdark"
        ? [
            "flirting",
            "dating surprises",
            "romantic moments",
            "things you feel comfortable sharing",
          ]
        : room.intensity === "bold"
          ? [
              "a brave choice",
              "a surprising friendship",
              "an unexpected first",
              "a lesson you learned",
            ]
          : [
              "food",
              "travel",
              "a hidden skill",
              "a childhood adventure",
              "a funny mishap",
              "a hobby",
            ];
    room.current_card = {
      id: randomUUID(),
      kind: "lies",
      text: "Two truths. One convincing lie.",
      theme: themes[(room.round_number - 1) % themes.length],
      deep: room.deep,
    };
    return true;
  }
  await c.query(
    "SELECT id FROM afterhours.profiles WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [members.map((m) => m.id)],
  );
  const seen = new Set(
    (
      await c.query(
        "SELECT card_id FROM afterhours.played_connection_cards WHERE profile_id=ANY($1::uuid[])",
        [members.map((m) => m.id)],
      )
    ).rows.map((r) => r.card_id),
  );
  const history =
    room.experience_version >= 3 ? await pairHistory(c, members) : null;
  const eligible = connectionCards.filter(
    (card) =>
      card.kind === room.current_game &&
      rank[card.heat] <= rank[room.intensity] &&
      (history ? !history.together.has(card.id) : !seen.has(card.id)) &&
      !room.used_cards.includes(card.id),
  );
  const preferred = eligible.filter((card) => card.heat === room.intensity);
  const pool = preferred.length ? preferred : eligible;
  if (!pool.length) return false;
  const card = history
    ? freshChoice(pool, history)
    : pool[randomInt(pool.length)];
  room.current_card = {
    id: card.id,
    kind: card.kind,
    text: card.text,
    options: card.options,
    ...(drop.cardIds.includes(card.id)
      ? {
          drop: {
            title: drop.title,
            expiresAt: Date.parse(drop.releasedAt) + 30 * 86400000,
          },
        }
      : {}),
    followUp:
      card.followUp +
      (room.deep
        ? card.kind === "bothsides"
          ? " Go deeper: what would you like your partner to understand about how you see yourself?"
          : " What experience shaped that answer, and what would you like the other person to understand?"
        : ""),
  };
  room.used_cards.push(card.id);
  if (history) await rememberPair(c, history.ids, card.id);
  await c.query(
    "INSERT INTO afterhours.played_connection_cards(profile_id,card_id) SELECT unnest($1::uuid[]),$2 ON CONFLICT DO NOTHING",
    [members.map((m) => m.id), card.id],
  );
  return true;
}
export function composeLie(room, input) {
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify({
        statements: input.statements,
        lie: input.lie,
        pass: input.pass === true,
      }),
    )
    .digest("hex");
  if (room.round_secret) {
    if (room.round_secret.fingerprint === fingerprint) return;
    throw fail("Your statements are already locked in.", 409);
  }
  if (input.pass === true) {
    room.round_secret = { fingerprint };
    room.current_card = { ...room.current_card, skipped: true };
    return;
  }
  if (
    !Array.isArray(input.statements) ||
    input.statements.length !== 3 ||
    input.statements.some(
      (s) => typeof s !== "string" || !s.trim() || s.length > 240,
    ) ||
    !Number.isInteger(input.lie) ||
    input.lie < 0 ||
    input.lie > 2
  )
    throw fail("Write three statements, then mark the one that is a lie.");
  const statements = input.statements.map((s) => s.trim());
  if (
    new Set(statements.map((s) => s.toLocaleLowerCase().normalize("NFKC")))
      .size !== 3
  )
    throw fail("Make each statement different.");
  const order = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = randomInt(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  room.round_secret = { fingerprint, lie: order.indexOf(input.lie) };
  room.current_card = {
    ...room.current_card,
    options: order.map((i) => statements[i]),
  };
}
export function reflectionAnswer(input) {
  if (input?.type === "pass") return { type: "pass" };
  if (
    input?.type !== "done" ||
    typeof input.text !== "string" ||
    input.text.length > 500
  )
    throw fail("Keep your reflection to 500 characters.");
  return { type: "done", text: input.text.trim() };
}
