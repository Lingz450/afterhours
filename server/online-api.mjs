import { validProfilePhoto } from "./profile-photo.mjs";
import { randomUUID, createHash } from "node:crypto";
import {
  bothSidesValue,
  clientKnowsBothSides,
  clientKnowsPartyGames,
  hasPartyGames,
  hasBothSides,
  connectionGames,
  connectionProjection,
  drawConnection,
  composeLie,
  reflectionAnswer,
} from "./connection-games.mjs";
import { createAccountRoom } from "./create-account-room.mjs";
import {
  closingCard,
  closingProjection,
  productProjection,
  nightAction,
  recordRound,
  finishNight,
} from "./night-rounds.mjs";
import {
  requireProfile,
  recordAnswerGame,
  isCompanionProfile,
  COMPANION_KEYS,
  publicPerson,
  heatRank,
  groupAllowed,
  enforceGroupCeilings,
  knownGroup,
} from "./product-common.mjs";
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  actorOf,
  gamesFor,
  hasJoinRound,
  maxPlayersFor,
  partyReady,
  roundPlayers,
  sizeProblem,
} from "./room-rules.mjs";
import { event } from "./product-metrics.mjs";
import {
  guessAnswer,
  partyGames,
  validatePartyAnswer,
} from "./party-games.mjs";
import { drawClassicPair } from "./pair-draw.mjs";
import { nextGameRoom } from "./next-game.mjs";
import { verifiedIdentity, onlineError as fail } from "./account-auth.mjs";
import {
  normalizeAudioMime,
  messageMentions,
  messageQuote,
} from "./chat-metadata.mjs";
import {
  voiceUploadAction,
  uploadedVoice,
  VOICE_PART_BYTES,
} from "./voice-uploads.mjs";

const uuid = (v) => typeof v === "string" && /^[a-f0-9-]{36}$/i.test(v);
const hash = (v) => createHash("sha256").update(v).digest("hex");
const present = (p) => ({
  id: p.id,
  name: p.display_name,
  avatar: p.avatar,
  color: p.color,
  bio: p.bio,
  photo: p.photo ?? null,
  preferences: p.preferences,
  discoveryChosen: Boolean(p.discovery_consent_at),
});
const validProfile = (p) =>
  p &&
  typeof p.name === "string" &&
  p.name.trim().length > 0 &&
  p.name.length <= 20 &&
  typeof p.bio === "string" &&
  p.bio.length <= 120 &&
  Number.isInteger(p.avatar) &&
  p.avatar >= 0 &&
  p.avatar <= 5 &&
  Number.isInteger(p.color) &&
  p.color >= 0 &&
  p.color <= 5 &&
  validProfilePhoto(p.photo);

export function projectChoices(room, everyone, allAnswers, you) {
  if (room.current_game === "lastcall")
    return closingProjection(everyone, allAnswers, you, room);
  if (connectionGames.includes(room.current_game))
    return connectionProjection(room, everyone, allAnswers, you);
  // Only the people playing this round answer it; a newcomer watches.
  const members = roundPlayers(room, everyone);
  const playing = new Set(members.map((m) => m.id));
  const answers = allAnswers.filter((a) => playing.has(a.profile_id));
  const expected =
    room.current_game === "truth"
      ? [actorOf(room, everyone)?.id]
      : members.map((m) => m.id);
  const complete =
    Boolean(room.current_card) &&
    expected.length > 0 &&
    expected.every((id) => answers.some((a) => a.profile_id === id));
  return {
    complete,
    responded: answers.map((a) => a.profile_id),
    yourAnswer: answers.find((a) => a.profile_id === you)?.answer ?? null,
    choices: complete
      ? answers.map((a) => ({ id: a.profile_id, answer: a.answer }))
      : [],
  };
}

export function validateOnlineAnswer(game, value, members) {
  if (value?.type === "pass") return { type: "pass" };
  if (
    game === "truth" &&
    value?.type === "done" &&
    (value.text === undefined ||
      (typeof value.text === "string" && value.text.length <= 500))
  )
    return { type: "done", text: value.text?.trim() ?? "" };
  if (game === "never" && ["have", "never"].includes(value?.value))
    return { type: "choice", value: value.value };
  if (game === "rather" && [0, 1].includes(value?.value))
    return { type: "choice", value: value.value };
  if (
    game === "bothsides" &&
    value?.type === "choice" &&
    bothSidesValue(value.value)
  )
    return { type: "choice", value: value.value };
  if (
    ["lies", "knowme", "together"].includes(game) &&
    value?.type === "choice" &&
    Number.isInteger(value.value) &&
    value.value >= 0 &&
    value.value < (game === "lies" ? 3 : 4)
  )
    return { type: "choice", value: value.value };
  if (game === "likely" && members.some((m) => m.id === value?.value))
    return { type: "choice", value: value.value };
  if (partyGames.includes(game)) {
    const answer = validatePartyAnswer(game, value);
    if (answer) return answer;
    if (game === "meld") throw fail("Type one word, up to 24 characters.");
    if (game === "whosaid") throw fail("Write a line, up to 140 characters.");
  }
  throw fail("Choose one of the options on this card.");
}

/**
 * Leaving a two-player table keeps the seat, so a dropped connection can walk
 * straight back in. The seat is marked by pushing seen_at far into the past
 * (see LEFT_MARK); no room stays open that long on its own, so anything older
 * than LEFT_AFTER means the player chose to leave, not that they lost signal.
 */
const LEFT_MARK = "interval '1 day'";
const LEFT_AFTER = "interval '6 hours'";
export async function membersFor(c, id, viewerId = null) {
  const joinRound = (await hasJoinRound(c)) ? "m.joined_round" : "0";
  return (
    await c.query(
      `SELECT ${joinRound} AS joined_round,p.id,p.display_name AS name,p.avatar,p.color,p.bio,
    (coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND p.auth_user_id IS NULL AND to_jsonb(p)->>'companion_key'=ANY($3::text[])) AS "isCompanion",
    to_jsonb(p)->>'companion_key' AS "companionKey",
    CASE WHEN p.preferences->>'photoVisibility'='played' AND p.id IS DISTINCT FROM $2::uuid AND NOT EXISTS(SELECT 1 FROM afterhours.pair_cards k WHERE k.first_id=least(p.id,$2::uuid) AND k.second_id=greatest(p.id,$2::uuid)) THEN NULL ELSE p.photo END AS photo,m.seat,
    m.seen_at>now()-interval '25 seconds' AS online,
    m.seen_at<now()-${LEFT_AFTER} AS left_room,
    m.typing_at>now()-interval '3 seconds' AS typing
    FROM afterhours.online_members m JOIN afterhours.profiles p ON p.id=m.profile_id
    WHERE m.room_id=$1 AND m.active ORDER BY m.seat`,
      [id, viewerId, COMPANION_KEYS],
    )
  ).rows;
}
async function draw(c, room, members, kind) {
  if (room.experience_version >= 3)
    return drawClassicPair(c, room, members, kind);
  // Serialize history reads across rooms that share an account. Sorting keeps
  // overlapping groups from taking these locks in different orders.
  await c.query(
    "SELECT id FROM afterhours.profiles WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [members.map((member) => member.id)],
  );
  const row = (
    await c.query(
      `SELECT id,kind,prompt,option_a,option_b FROM afterhours.cards
    WHERE owner_profile_id IS NULL AND kind=$1 AND intensity=$2 AND (spicy OR NOT deep OR $3)
    AND (NOT adult OR $2='afterdark') AND NOT(id=ANY($4::text[]))
    AND NOT EXISTS(SELECT 1 FROM afterhours.played_cards h WHERE h.card_id=cards.id AND h.profile_id=ANY($5::uuid[]))
    ORDER BY CASE WHEN $2='afterdark' THEN spicy ELSE false END DESC,
    CASE WHEN $2='afterdark' THEN adult ELSE false END DESC,random() LIMIT 1`,
      [
        kind,
        room.intensity,
        room.deep,
        room.used_cards,
        members.filter((m) => !m.isCompanion).map((m) => m.id),
      ],
    )
  ).rows[0];
  if (!row) return null;
  room.used_cards.push(row.id);
  room.current_card = {
    id: row.id,
    kind: row.kind,
    text: row.prompt,
    ...(row.option_a ? { options: [row.option_a, row.option_b] } : {}),
  };
  await c.query(
    `INSERT INTO afterhours.played_cards(profile_id,card_id) SELECT unnest($1::uuid[]),$2 ON CONFLICT DO NOTHING`,
    [members.filter((m) => !m.isCompanion).map((m) => m.id), row.id],
  );
  return room.current_card;
}
async function beginRound(c, room, everyone) {
  room.current_card = null;
  room.round_secret = null;
  if (closingCard(room)) return;
  // Cards are dealt to the people playing this round.
  const members = roundPlayers(room, everyone);
  if (
    room.experience_version >= 3 &&
    room.extras?.warmup &&
    room.round_number === 4 &&
    room.intensity === "chill" &&
    !room.extras.moodProposal
  ) {
    const profiles = await groupAllowed(
      c,
      members.map((m) => m.id),
    );
    if (profiles.every((p) => heatRank[p.preferences?.ceiling ?? "bold"] >= 1))
      room.extras.moodProposal = {
        id: randomUUID(),
        heat: "bold",
        deep: false,
        votes: [],
      };
  }
  // Both Sides is for exactly two, so a mix leaves it out of a bigger table.
  const available = gamesFor(
    room.game_roster ?? ["truth", "never", "likely", "rather"],
    members.length,
  );
  const attempts = room.mode === "mix" ? available.length : 1;
  for (let offset = 0; offset < attempts; offset++) {
    room.current_game =
      room.mode === "mix"
        ? available[(room.round_number - 1 + offset) % available.length]
        : room.mode;
    if (room.current_game === "truth") return;
    const drawn = connectionGames.includes(room.current_game)
      ? await drawConnection(c, room, members)
      : await draw(c, room, members, room.current_game);
    if (drawn) return;
  }
  room.status = "finished";
  room.exhausted = true;
}
async function saveRoom(c, r) {
  await c.query(
    `UPDATE afterhours.online_rooms SET status=$2,round_number=$3,turn_index=$4,current_game=$5,
    current_card=$6,used_cards=$7,exhausted=$8,round_secret=$9,extras=$10,intensity=$11,deep=$12,touched_at=now() WHERE id=$1`,
    [
      r.id,
      r.status,
      r.round_number,
      r.turn_index,
      r.current_game,
      r.current_card,
      r.used_cards,
      r.exhausted,
      r.round_secret ?? null,
      r.extras ?? {},
      r.intensity,
      r.deep,
    ],
  );
}
export async function snapshot(c, room, you) {
  const members = await membersFor(c, room.id, you);
  const answers = (
    await c.query(
      "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
      [room.id, room.round_number],
    )
  ).rows;
  const result = projectChoices(room, members, answers, you);
  const messages = (
    await c.query(
      "SELECT metadata FROM afterhours.online_messages WHERE room_id=$1 ORDER BY created_at,id",
      [room.id],
    )
  ).rows.map((r) => r.metadata);
  return {
    id: room.id,
    serverTime: Date.now(),
    revision: Number(room.revision ?? 0),
    hostId: room.host_profile_id,
    you,
    members: members.map(({ joined_round: joined, ...person }) => ({
      ...person,
      joinedRound: joined,
      ...(person.isCompanion
        ? {
            thinking: ["thinking", "typing"].includes(
              room.extras?.companion?.status,
            ),
          }
        : {}),
    })),
    mode: room.mode,
    heat: room.intensity,
    deep: room.deep,
    rounds: room.max_rounds,
    round: room.round_number,
    game: room.current_game ?? room.mode,
    phase:
      room.status === "waiting"
        ? "waiting"
        : room.status === "closed"
          ? "closed"
          : room.status === "finished"
            ? "finished"
            : room.current_game === "lies" &&
                !room.current_card?.options &&
                !room.current_card?.skipped
              ? "compose"
              : room.current_game === "together" &&
                  result.choicesComplete &&
                  !result.complete
                ? "reflect"
                : room.current_game === "whosaid" &&
                    result.choicesComplete &&
                    !result.complete
                  ? "guess"
                  : !room.current_card
                    ? "choose"
                    : result.complete
                      ? "reveal"
                      : "answer",
    turnId: actorOf(room, members)?.id ?? null,
    // Who is playing this round, and the table's size limits. Anyone else is
    // watching and plays from the next card.
    players: roundPlayers(room, members).map((m) => m.id),
    minPlayers: MIN_PLAYERS,
    capacity: MAX_PLAYERS,
    prompt: room.current_card,
    exhausted: room.exhausted,
    product: productProjection(room, you),
    companion: publicCompanionState(room.extras?.companion),
    ...result,
    messages,
    typing: members.filter((m) => m.typing && m.id !== you),
  };
}

const COMPANION_ACTIONS = new Set([
  "choose",
  "compose",
  "answer",
  "reflect",
  "lastcall-answer",
  "ready",
  "typing",
  "send",
  "reaction",
  "story-response",
  "follow-up",
  "mood-vote",
  "rematch",
]);
export function assertRoomActor(room, members, me, action) {
  requireProfile(me);
  if (!members.some((m) => m.id === me.id))
    throw fail("You’re no longer at this table.", 403, "not_member");
  if (me.is_companion === true) {
    if (
      !isCompanionProfile(me) ||
      me.id === room.host_profile_id ||
      !COMPANION_ACTIONS.has(action)
    )
      throw fail("AI companions cannot use host or account controls.", 403);
  } else if (!me.auth_user_id)
    throw fail("This player identity cannot act in a room.", 403);
  if (room.status === "closed")
    throw fail("This room is closed.", 404, "room_closed");
}
function publicCompanionState(value) {
  if (!value || !COMPANION_KEYS.includes(value.key)) return null;
  const status = [
    "idle",
    "thinking",
    "typing",
    "retrying",
    "limit",
    "paused",
    "leaving",
  ].includes(value.status)
    ? value.status
    : "idle";
  return {
    key: value.key,
    profileId: value.profileId ?? null,
    status,
    pending: Boolean(value.pending),
    error:
      status === "retrying"
        ? "Your AI companion lost signal for a moment. Retrying…"
        : status === "paused"
          ? String(value.error ?? "Let’s take a moment.").slice(0, 300)
          : null,
    retryAt: value.retryAt ?? null,
    limit:
      status === "limit" ? "Your companion play limit has been reached." : null,
    warmup: Boolean(value.warmup),
    keepOnJoin: Boolean(value.keepOnJoin),
    removeRequested: Boolean(value.removeRequested),
    ...(Array.isArray(value.support)
      ? {
          support: {
            links: value.support
              .filter(
                (v) =>
                  v &&
                  typeof v.label === "string" &&
                  typeof v.url === "string" &&
                  /^https:\/\//.test(v.url),
              )
              .slice(0, 4)
              .map(({ label, url }) => ({ label, url })),
          },
        }
      : {}),
  };
}

export async function performAction(c, room, members, me, action, input = {}) {
  assertRoomActor(room, members, me, action);
  // Rules for a round look at the people playing it. `members` is everyone
  // seated, which includes anyone who joined during the round.
  const players = roundPlayers(room, members);
  const joinsNextCard =
    "You’ll join in from the next card. For now, watch this one.";
  const host = room.host_profile_id === me.id;
  const roundAnswers = (
    await c.query(
      "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
      [room.id, room.round_number],
    )
  ).rows;
  const projection = projectChoices(room, members, roundAnswers, me.id);
  const handled = await nightAction(
    c,
    room,
    players,
    me,
    action,
    input,
    projection,
  );
  if (["upload-start", "upload-chunk", "upload-cancel"].includes(action))
    return voiceUploadAction(c, room, me.id, action, input);
  if (handled) {
    const nowAnswers = (
      await c.query(
        "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
        [room.id, room.round_number],
      )
    ).rows;
    const nowProjection = projectChoices(room, members, nowAnswers, me.id);
    if (
      action === "ready" &&
      players.every((p) => room.extras.ready?.includes(p.id))
    ) {
      await recordRound(c, room, players, nowProjection, nowAnswers);
      if (room.round_number >= room.max_rounds) {
        room.status = "finished";
        await finishNight(c, room, roundPlayers(room, members));
      } else {
        room.round_number++;
        room.turn_index++;
        room.extras.ready = [];
        room.extras.followUp = false;
        await beginRound(c, room, members);
      }
    }
    await saveRoom(c, room);
  } else if (action === "start") {
    if (!host) throw fail("Only the host can start the game.", 403);
    if (room.status !== "waiting")
      throw fail("This game has already started.", 409);
    // Mobile browsers suspend polling in the background. Presence is a
    // status hint; it must not remove an authenticated member's seat.
    const tooFew = sizeProblem(room.mode, members.length);
    if (tooFew) throw fail(tooFew);
    room.status = "playing";
    room.round_number = 1;
    room.turn_index = 0;
    if (room.experience_version >= 3)
      room.extras.familiar = await knownGroup(
        c,
        members.map((m) => m.id),
      );
    await beginRound(c, room, members);
    if (room.experience_version >= 3)
      for (const [i, m] of members.entries()) {
        if (m.isCompanion) continue;
        await event(
          c,
          "table_ready",
          `${room.night_id}:ready:${i}`,
          m.id,
          room.night_id,
          { via: room.extras?.via ?? "invite" },
        );
      }
    await saveRoom(c, room);
  } else if (action === "choose") {
    if (
      room.status !== "playing" ||
      room.current_game !== "truth" ||
      room.current_card ||
      input.round !== room.round_number
    )
      throw fail("This card has already changed.", 409);
    if (actorOf(room, members)?.id !== me.id)
      throw fail("It is another player’s turn to choose.", 403);
    if (!["truth", "dare"].includes(input.kind))
      throw fail("Choose truth or dare.");
    if (!(await draw(c, room, players, input.kind)))
      throw fail("That deck is all told. Try the other choice.");
    await saveRoom(c, room);
  } else if (action === "compose") {
    if (
      room.status !== "playing" ||
      room.current_game !== "lies" ||
      input.round !== room.round_number
    )
      throw fail("This round has changed.", 409);
    if (actorOf(room, members)?.id !== me.id)
      throw fail("It is another player's turn to write.", 403);
    composeLie(room, input);
    await saveRoom(c, room);
  } else if (action === "reflect") {
    if (
      room.status !== "playing" ||
      !["together", "whosaid"].includes(room.current_game) ||
      input.round !== room.round_number
    )
      throw fail("This round has changed.", 409);
    const answers = (
      await c.query(
        "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
        [room.id, room.round_number],
      )
    ).rows;
    if (!players.some((p) => p.id === me.id)) throw fail(joinsNextCard, 403);
    const projection = projectChoices(room, members, answers, me.id);
    if (!projection.choicesComplete || projection.outcome?.passed)
      throw fail("Choose together before sharing a reflection.", 409);
    if (
      !answers.some((a) => a.profile_id === me.id && a.answer.type !== "pass")
    )
      throw fail("Only players who chose can share a reflection.", 403);
    const reflection =
      room.current_game === "whosaid"
        ? guessAnswer(input.answer, room, answers, me.id)
        : reflectionAnswer(input.answer);
    const previous = answers.find((a) => a.profile_id === me.id)?.reflection;
    if (
      previous &&
      (previous.type !== reflection.type ||
        previous.text !== reflection.text ||
        JSON.stringify(previous.map) !== JSON.stringify(reflection.map))
    )
      throw fail("Your reflection is already shared.", 409);
    await c.query(
      "UPDATE afterhours.online_answers SET reflection=$4 WHERE room_id=$1 AND round_number=$2 AND profile_id=$3 AND reflection IS NULL",
      [room.id, room.round_number, me.id, reflection],
    );
    await recordAnswerGame(c, room, me.id);
  } else if (action === "answer") {
    if (
      room.status !== "playing" ||
      !room.current_card ||
      input.round !== room.round_number
    )
      throw fail("This card has changed. Read the current card.", 409);
    if (!players.some((p) => p.id === me.id)) throw fail(joinsNextCard, 403);
    if (room.current_game === "truth" && actorOf(room, members)?.id !== me.id)
      throw fail("It is another player’s turn to answer.", 403);
    if (
      room.current_game === "lies" &&
      (!room.current_card.options || room.current_card.skipped)
    )
      throw fail("Wait for the three statements.", 409);
    if (room.current_game === "lies" && actorOf(room, members)?.id === me.id)
      throw fail("The others get to guess this time.", 403);
    const answer = validateOnlineAnswer(
      room.current_game,
      input.answer,
      players,
    );
    const previous = (
      await c.query(
        "SELECT answer FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2 AND profile_id=$3",
        [room.id, room.round_number, me.id],
      )
    ).rows[0];
    const changed =
      previous &&
      (previous.answer.type !== answer.type ||
        previous.answer.value !== answer.value ||
        previous.answer.text !== answer.text);
    if (changed) {
      // A player can change their answer until it has been revealed. Once
      // everyone's choices are in, the round is final.
      const rows = (
        await c.query(
          "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
          [room.id, room.round_number],
        )
      ).rows;
      const progress = projectChoices(room, members, rows, me.id);
      if (progress.choicesComplete ?? progress.complete)
        throw fail(
          "This round has been revealed, so your answer is final.",
          409,
        );
      await c.query(
        "UPDATE afterhours.online_answers SET answer=$4 WHERE room_id=$1 AND round_number=$2 AND profile_id=$3",
        [room.id, room.round_number, me.id, answer],
      );
    } else
      await c.query(
        "INSERT INTO afterhours.online_answers(room_id,round_number,profile_id,answer) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
        [room.id, room.round_number, me.id, answer],
      );
    await recordAnswerGame(c, room, me.id);
  } else if (action === "continue") {
    // Carry on in this room with a new game instead of sharing a new link.
    if (!host) throw fail("Only the host can set up the next game.", 403);
    if (room.status !== "finished")
      throw fail("Finish this game before starting another.", 409);
    if (members.length < MIN_PLAYERS)
      throw fail("You need at least two players at the table.", 409);
    const next = nextGameRoom(input);
    next.game_roster = await partyReady(c, next.mode, next.game_roster);
    const tooMany = sizeProblem(next.mode, members.length);
    if (tooMany) throw fail(tooMany, 409);
    await enforceGroupCeilings(
      c,
      members.map((m) => m.id),
      { heat: next.intensity },
    );
    if (room.extras?.rematch?.roomId)
      throw fail("Your next table is already open.", 409);
    // Answers are keyed by round number, which starts again at 1. The chat
    // and each account's played-card history stay as they are.
    await c.query("DELETE FROM afterhours.online_answers WHERE room_id=$1", [
      room.id,
    ]);
    // A fresh game starts from the lounge, so everyone is in from round one.
    if (await hasJoinRound(c))
      await c.query(
        "UPDATE afterhours.online_members SET joined_round=0 WHERE room_id=$1",
        [room.id],
      );
    const reset = await c.query(
      `UPDATE afterhours.online_rooms SET mode=$2,intensity=$3,deep=$4,max_rounds=$5,game_roster=$6,
          status=$7,round_number=$8,turn_index=$9,current_game=$10,current_card=$11,used_cards=$12,
          exhausted=$13,round_secret=$14,night_id=gen_random_uuid(),extras=$15,
          expires_at=now()+interval '4 hours',touched_at=now() WHERE id=$1 RETURNING night_id,extras`,
      [
        room.id,
        next.mode,
        next.intensity,
        next.deep,
        next.max_rounds,
        next.game_roster,
        next.status,
        next.round_number,
        next.turn_index,
        next.current_game,
        next.current_card,
        next.used_cards,
        next.exhausted,
        next.round_secret,
        {
          preset: "custom",
          via: "continue",
          ...(room.extras?.companion
            ? {
                companion: {
                  key: room.extras.companion.key,
                  profileId: room.extras.companion.profileId,
                  status: "idle",
                  pending: false,
                  warmup: false,
                  keepOnJoin: room.extras.companion.keepOnJoin === true,
                },
              }
            : {}),
          recap: {
            rounds: 0,
            games: [],
            matches: 0,
            together: 0,
            correct: 0,
            guesses: 0,
          },
        },
      ],
    );
    Object.assign(room, next, reset.rows[0]);
  } else if (["next", "skip"].includes(action)) {
    if (!host) throw fail("Only the host can deal the next card.", 403);
    if (room.status !== "playing" || input.round !== room.round_number)
      throw fail("This card has already changed.", 409);
    const answers = (
      await c.query(
        "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
        [room.id, room.round_number],
      )
    ).rows;
    if (
      action === "next" &&
      !projectChoices(room, members, answers, me.id).complete
    )
      throw fail("Wait for everyone to answer, or pass this round.", 409);
    await recordRound(
      c,
      room,
      players,
      projectChoices(room, members, answers, me.id),
      answers,
      action === "skip",
    );
    if (room.round_number >= room.max_rounds) {
      room.status = "finished";
      await finishNight(c, room, members);
    } else {
      room.round_number++;
      room.turn_index++;
      if (room.experience_version >= 3) {
        room.extras.ready = [];
        room.extras.followUp = false;
      }
      await beginRound(c, room, members);
    }
    await saveRoom(c, room);
  } else if (action === "typing") {
    await c.query(
      "UPDATE afterhours.online_members SET typing_at=CASE WHEN $3 THEN now() ELSE NULL END WHERE room_id=$1 AND profile_id=$2",
      [room.id, me.id, input.active === true],
    );
  } else if (action === "send") {
    if (!uuid(input.id)) throw fail("That message could not be sent.");
    const duplicate = (
      await c.query(
        "SELECT metadata FROM afterhours.online_messages WHERE room_id=$1 AND author_id=$2 AND client_message_id=$3",
        [room.id, me.id, input.id],
      )
    ).rows[0];
    if (duplicate) return { message: duplicate.metadata };
    const last = (
      await c.query(
        "SELECT created_at FROM afterhours.online_messages WHERE room_id=$1 AND author_id=$2 ORDER BY created_at DESC LIMIT 1",
        [room.id, me.id],
      )
    ).rows[0];
    if (last && Date.now() - new Date(last.created_at).getTime() < 400)
      throw fail("Give that last message a moment to land.", 429);
    const message = {
      id: randomUUID(),
      clientMessageId: input.id,
      authorId: me.id,
      author: me.display_name,
      ...(isCompanionProfile(me)
        ? { authorIsCompanion: true, authorCompanionKey: me.companion_key }
        : {}),
      authorAvatar: me.avatar,
      authorColor: me.color,
      time: Date.now(),
      round: Math.max(1, room.round_number),
      type: input.type,
    };
    const mentions = messageMentions(input.mentionIds, members);
    if (mentions.length) message.mentions = mentions;
    if (input.replyToId !== undefined) {
      if (!uuid(input.replyToId) || input.replyToCardId !== undefined)
        throw fail("Choose a message in this room to reply to.");
      const parent = (
        await c.query(
          "SELECT metadata FROM afterhours.online_messages WHERE room_id=$1 AND id=$2",
          [room.id, input.replyToId],
        )
      ).rows[0]?.metadata;
      if (!parent)
        throw fail("That message is no longer available in this room.", 404);
      message.reply = messageQuote(parent);
    } else if (input.replyToCardId !== undefined) {
      if (!room.current_card || input.replyToCardId !== room.current_card.id)
        throw fail(
          "That card has changed. Reply to the current card instead.",
          409,
        );
      message.reply = {
        id: room.current_card.id,
        author: "The card",
        type: "card",
        text: (
          room.current_card.options?.join(" / ") ?? room.current_card.text
        ).slice(0, 180),
        round: room.round_number,
      };
    }
    let audio = null;
    if (input.type === "text") {
      if (
        typeof input.text !== "string" ||
        !input.text.trim() ||
        input.text.length > 1000
      )
        throw fail("Keep messages between 1 and 1,000 characters.");
      message.text = input.text.trim();
    } else if (input.type === "voice") {
      const mime = normalizeAudioMime(input.mime);
      if (!mime)
        throw fail(
          "This recording format is not supported. Try recording again in an updated browser.",
        );
      if (input.uploadId !== undefined) {
        const uploaded = await uploadedVoice(c, room, me.id, input);
        audio = uploaded.audio;
        message.mime = uploaded.mime;
        message.duration = uploaded.duration;
      } else {
        if (
          typeof input.data !== "string" ||
          input.data.length > 2796204 ||
          !/^[A-Za-z0-9+/]*={0,2}$/.test(input.data) ||
          !Number.isFinite(input.duration) ||
          input.duration <= 0 ||
          input.duration > 60
        )
          throw fail("Voice notes can be up to 60 seconds and 2 MB.");
        audio = Buffer.from(input.data, "base64");
        if (!audio.length || audio.length > 2097152)
          throw fail("That voice note is too large.");
        message.mime = mime;
        message.duration = input.duration;
      }
      message.bytes = audio.length;
    } else throw fail("This message type is not supported.");
    await c.query(
      "INSERT INTO afterhours.online_messages(id,room_id,author_id,client_message_id,metadata,audio) VALUES($1,$2,$3,$4,$5,$6)",
      [message.id, room.id, me.id, input.id, message, audio],
    );
    if (input.uploadId)
      await c.query(
        "DELETE FROM afterhours.online_voice_uploads WHERE id=$1 AND room_id=$2 AND author_id=$3",
        [input.uploadId, room.id, me.id],
      );
    await c.query(
      `DELETE FROM afterhours.online_messages WHERE room_id=$1 AND id IN(SELECT id FROM(SELECT id,row_number() OVER w AS n,sum(coalesce(octet_length(audio),0)) OVER w AS bytes FROM afterhours.online_messages WHERE room_id=$1 WINDOW w AS(ORDER BY created_at DESC,id DESC)) q WHERE n>120 OR bytes>16777216)`,
      [room.id],
    );
    await c.query(
      "UPDATE afterhours.online_rooms SET touched_at=now() WHERE id=$1",
      [room.id],
    );
    return { message };
  } else if (action === "audio") {
    if (!uuid(input.id)) throw fail("Invalid voice note.");
    if (
      input.offset !== undefined &&
      (!Number.isInteger(input.offset) ||
        input.offset < 0 ||
        input.offset % VOICE_PART_BYTES !== 0)
    )
      throw fail("Invalid voice note offset.");
    const offset = input.offset ?? 0;
    const note = (
      await c.query(
        "SELECT substring(audio from $3 for $4) AS audio,metadata,octet_length(audio) AS bytes FROM afterhours.online_messages WHERE room_id=$1 AND id=$2 AND audio IS NOT NULL",
        [
          room.id,
          input.id,
          offset + 1,
          input.offset !== undefined ? VOICE_PART_BYTES : 2097152,
        ],
      )
    ).rows[0];
    if (!note) throw fail("That voice note is no longer available.", 404);
    if (note.bytes > 2097152 && input.offset === undefined)
      throw fail("Refresh the page to play this larger voice note.", 413);
    if (offset >= note.bytes) throw fail("Invalid voice note offset.", 416);
    return { audio: note.audio, mime: note.metadata.mime };
  } else if (action === "leave") {
    if (host && members.length > 2) {
      // The table carries on: the next person in seat order becomes host and
      // can share the same invitation link.
      const next = members.find((m) => m.id !== me.id && !m.isCompanion);
      if (!next) {
        room.status = "closed";
        await saveRoom(c, room);
        return { left: true };
      }
      await c.query(
        "UPDATE afterhours.online_members SET active=false WHERE room_id=$1 AND profile_id=$2",
        [room.id, me.id],
      );
      await c.query(
        "UPDATE afterhours.online_rooms SET host_profile_id=$2,revision=revision+1,touched_at=now() WHERE id=$1",
        [room.id, next.id],
      );
    } else if (host) {
      room.status = "closed";
      await saveRoom(c, room);
    } else if (room.status === "waiting" || members.length > 2)
      // In the lounge, or at a bigger table, leaving gives up the seat so the
      // others are not left waiting for an answer. With two players the seat
      // is kept, so a dropped connection can come straight back.
      await c.query(
        "UPDATE afterhours.online_members SET active=false WHERE room_id=$1 AND profile_id=$2",
        [room.id, me.id],
      );
    else
      await c.query(
        `UPDATE afterhours.online_members SET seen_at=now()-${LEFT_MARK} WHERE room_id=$1 AND profile_id=$2`,
        [room.id, me.id],
      );
    return { left: true };
  } else if (!["join", "poll"].includes(action))
    throw fail("Unknown room action.");
  if (room.experience_version >= 3) {
    const finalAnswers = (
      await c.query(
        "SELECT profile_id,answer,reflection FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2",
        [room.id, room.round_number],
      )
    ).rows;
    const finalProjection = projectChoices(room, members, finalAnswers, me.id);
    const kind =
      room.current_game === "together"
        ? finalProjection.complete
          ? "reflections"
          : finalProjection.choicesComplete
            ? "choices"
            : null
        : finalProjection.complete
          ? "choices"
          : null;
    if (
      kind &&
      (room.extras.reveal?.round !== room.round_number ||
        room.extras.reveal?.kind !== kind)
    )
      room.extras.reveal = {
        round: room.round_number,
        kind,
        at: Date.now() + 1800,
      };
    if (finalProjection.complete)
      await recordRound(
        c,
        room,
        roundPlayers(room, members),
        finalProjection,
        finalAnswers,
      );
    if (room.status === "finished") await finishNight(c, room, members);
    await saveRoom(c, room);
  }
  const revision = (
    await c.query(
      "UPDATE afterhours.online_rooms SET touched_at=now(),revision=revision+1 WHERE id=$1 RETURNING revision",
      [room.id],
    )
  ).rows[0];
  room.revision = revision.revision;
  return { room: await snapshot(c, room, me.id) };
}

export function attachOnlineApi(
  router,
  pool,
  { authenticate = verifiedIdentity, companionHooks = {} } = {},
) {
  router.post("/api/invitation", async (req, res) => {
    try {
      if (
        !pool ||
        !uuid(req.body?.roomId) ||
        typeof req.body?.invite !== "string" ||
        req.body.invite.length > 100
      )
        return res.status(404).json({
          error: "This seat is unavailable. Ask your person for a new link.",
        });
      const r = (
        await pool.query(
          `SELECT r.*,p.id AS host_id,p.display_name,p.avatar,p.color,p.photo,p.preferences FROM afterhours.online_rooms r JOIN afterhours.profiles p ON p.id=r.host_profile_id WHERE r.id=$1 AND r.invite_hash=$2 AND r.status IN ('waiting','playing','finished') AND r.expires_at>now() AND r.touched_at>now()-interval '30 minutes' AND p.disabled_at IS NULL AND NOT p.review_hold AND (SELECT count(*) FROM afterhours.online_members m JOIN afterhours.profiles occupant ON occupant.id=m.profile_id WHERE m.room_id=r.id AND m.active AND NOT (coalesce(r.extras->'companion'->>'warmup','false')='true' AND coalesce(r.extras->'companion'->>'keepOnJoin','false')='false' AND coalesce((to_jsonb(occupant)->>'is_companion')::boolean,false) AND occupant.auth_user_id IS NULL))<(CASE WHEN r.mode='bothsides' THEN 2 ELSE $3::int END)`,
          [req.body.roomId, hash(req.body.invite), MAX_PLAYERS],
        )
      ).rows[0];
      // A game that is already running can only be joined once the database has
      // the join-round column; until then the invitation is for a fresh lounge.
      if (r && r.status !== "waiting" && !(await hasJoinRound(pool)))
        return res.status(404).json({
          error: "This seat is unavailable. Ask your person for a new link.",
        });
      const here = r
        ? Number(
            (
              await pool.query(
                "SELECT count(*) AS n FROM afterhours.online_members WHERE room_id=$1 AND active",
                [r.id],
              )
            ).rows[0].n,
          )
        : 0;
      if (!r) {
        // Say why, so someone opening an old or full link knows what to do.
        // Only a holder of the invitation can learn this, and only the state of
        // the room: never who is in it.
        const why = uuid(req.body.roomId)
          ? (
              await pool.query(
                `SELECT r.status,r.mode,
                (r.expires_at<=now() OR r.touched_at<=now()-interval '30 minutes') AS expired,
                (SELECT count(*) FROM afterhours.online_members m WHERE m.room_id=r.id AND m.active)::int AS seated
                FROM afterhours.online_rooms r WHERE r.id=$1 AND r.invite_hash=$2`,
                [req.body.roomId, hash(req.body.invite)],
              )
            ).rows[0]
          : undefined;
        const [code, error] = !why
          ? [
              "room_unavailable",
              "This seat is unavailable. Ask your person for a new link.",
            ]
          : why.status === "closed"
            ? [
                "room_closed",
                "The host closed this room. Ask your person for a new link.",
              ]
            : why.expired
              ? [
                  "room_expired",
                  "This invitation has expired. Ask your person for a new link.",
                ]
              : why.seated >= (why.mode === "bothsides" ? 2 : MAX_PLAYERS)
                ? [
                    "room_full",
                    "This table is full. Ask your person to make room, or start your own.",
                  ]
                : [
                    "room_unavailable",
                    "This seat is unavailable. Ask your person for a new link.",
                  ];
        return res.status(404).json({ error, code });
      }
      await event(
        pool,
        "invite_opened",
        `${r.night_id}:invitation-opened`,
        null,
        r.night_id,
      );
      const companions = (
        await pool.query(
          `SELECT p.id,p.display_name AS name,p.avatar,p.color,to_jsonb(p)->>'companion_key' AS "companionKey" FROM afterhours.online_members m JOIN afterhours.profiles p ON p.id=m.profile_id WHERE m.room_id=$1 AND m.active AND coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND p.auth_user_id IS NULL AND to_jsonb(p)->>'companion_key'=ANY($2::text[]) ORDER BY m.seat`,
          [r.id, COMPANION_KEYS],
        )
      ).rows.map((p) => ({ ...p, isCompanion: true }));
      res.json({
        host: publicPerson({ ...r, id: r.host_id }),
        plan: {
          mode: r.mode,
          heat: r.intensity,
          deep: r.deep,
          rounds: r.max_rounds,
          preset: r.extras?.preset,
        },
        // Who is already here, and whether the game is under way, so a new
        // arrival knows what they are joining.
        table: {
          companions,
          players: here,
          capacity: r.mode === "bothsides" ? 2 : MAX_PLAYERS,
          started: r.status !== "waiting",
        },
      });
    } catch {
      res
        .status(503)
        .json({ error: "Your invitation is taking a moment. Try again." });
    }
  });
  const handle = (fn) => async (req, res) => {
    let c;
    try {
      if (!pool) throw fail("Online rooms are not configured yet.", 503);
      const user = await authenticate(req, pool);
      c = await pool.connect();
      await c.query("BEGIN");
      const result = await fn(req, c, user);
      await c.query("COMMIT");
      c.release();
      c = null;
      const companionRoomId = result?._companionRoomId;
      const viewerId = result?._companionViewerId;
      if (result) {
        delete result._companionRoomId;
        delete result._companionViewerId;
      }
      if (companionRoomId && viewerId && companionHooks.processRoomWork) {
        try {
          await companionHooks.processRoomWork(pool, companionRoomId, {
            actorId: viewerId,
          });
          if (result.room) {
            c = await pool.connect();
            const current = (
              await c.query(
                "SELECT r.* FROM afterhours.online_rooms r JOIN afterhours.online_members m ON m.room_id=r.id AND m.profile_id=$2 AND m.active WHERE r.id=$1",
                [companionRoomId, viewerId],
              )
            ).rows[0];
            if (current) result.room = await snapshot(c, current, viewerId);
            c.release();
            c = null;
          }
        } catch {
          c?.release();
          c = null;
        }
      }
      if (result?.audio) {
        res.type(result.mime ?? "application/octet-stream");
        return res.send(result.audio);
      }
      res.json({ ok: true, ...result });
    } catch (e) {
      if (c) await c.query("ROLLBACK").catch(() => {});
      res.status(e.status ?? 503).json({
        ok: false,
        error: e.status ? e.message : "The room is taking a moment. Try again.",
        ...(e.code ? { code: e.code } : {}),
      });
    } finally {
      c?.release();
    }
  };
  router.get(
    "/api/online/account",
    handle(async (_req, c, user) => {
      const p = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE auth_user_id=$1",
          [user.id],
        )
      ).rows[0];
      return {
        profile: p ? present(p) : null,
        adultConfirmed: Boolean(p?.adult_confirmed_at),
      };
    }),
  );
  router.post(
    "/api/online/account",
    handle(async (req, c, user) => {
      const input = req.body;
      if (!validProfile(input))
        throw fail("Check your name, bio, and profile photo.");
      const previous = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE auth_user_id=$1 FOR UPDATE",
          [user.id],
        )
      ).rows[0];
      if (!previous?.adult_confirmed_at && input.adultConfirmed !== true)
        throw fail("Confirm you are 18 or older before playing online.");
      const p = (
        await c.query(
          `INSERT INTO afterhours.profiles(auth_user_id,display_name,bio,avatar,color,photo,adult_confirmed_at)
      VALUES($1,$2,$3,$4,$5,$6,now()) ON CONFLICT(auth_user_id) DO UPDATE SET display_name=$2,bio=$3,avatar=$4,color=$5,photo=$6,updated_at=now(),adult_confirmed_at=coalesce(profiles.adult_confirmed_at,now()) RETURNING *`,
          [
            user.id,
            input.name.trim(),
            input.bio.trim(),
            input.avatar,
            input.color,
            input.photo === undefined ? (previous?.photo ?? null) : input.photo,
          ],
        )
      ).rows[0];
      if (input.discoverable !== undefined) {
        if (typeof input.discoverable !== "boolean")
          throw fail("Choose whether other players can find you.");
        await c.query(
          "UPDATE afterhours.profiles SET discovery_consent_at=now() WHERE id=$1",
          [p.id],
        );
        await c.query(
          "INSERT INTO afterhours.player_discovery(profile_id,discoverable) VALUES($1,$2) ON CONFLICT(profile_id) DO UPDATE SET discoverable=$2",
          [p.id, input.discoverable],
        );
        p.discovery_consent_at = new Date();
      }
      if (!previous?.adult_confirmed_at)
        await event(c, "profile_ready", `profile:${randomUUID()}`, p.id, null, {
          via: input.via === "invite" ? "invite" : "direct",
        });
      return { profile: present(p), adultConfirmed: true };
    }),
  );
  router.post(
    "/api/online/room",
    handle(async (req, c, user) => {
      const b = req.body ?? {};
      const me = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE auth_user_id=$1",
          [user.id],
        )
      ).rows[0];
      requireProfile(me);
      if (!me?.adult_confirmed_at)
        throw fail("Finish setting up your verified profile first.", 403);
      if (b.action === "create") {
        const { room, invite } = await createAccountRoom(c, me.id, b.input);
        await companionHooks.queueRoomWork?.(
          c,
          room,
          await membersFor(c, room.id, me.id),
        );
        return {
          room: await snapshot(c, room, me.id),
          invite,
          _companionRoomId: room.id,
          _companionViewerId: me.id,
        };
      }
      if (!uuid(b.roomId))
        throw fail("This invitation is not valid.", 400, "room_unavailable");
      const room = (
        await c.query(
          "SELECT * FROM afterhours.online_rooms WHERE id=$1 FOR UPDATE",
          [b.roomId],
        )
      ).rows[0];
      if (!room)
        throw fail(
          "We can’t find this room. Ask your friend for a new invitation.",
          404,
          "room_unavailable",
        );
      if (room.status === "closed")
        throw fail(
          "The host closed this room. Start a new room to keep playing.",
          404,
          "room_closed",
        );
      if (
        new Date(room.expires_at) < new Date() ||
        Date.now() - new Date(room.touched_at).getTime() > 1800000
      )
        throw fail(
          "This room has expired. Start a new room to keep playing.",
          404,
          "room_expired",
        );
      const block = await c.query(
        `SELECT 1 FROM afterhours.player_blocks b JOIN afterhours.online_members m
        ON m.room_id=$2 AND m.active AND m.profile_id<>$1
        WHERE (b.blocker_id=$1 AND b.blocked_id=m.profile_id)
        OR (b.blocked_id=$1 AND b.blocker_id=m.profile_id) LIMIT 1`,
        [me.id, room.id],
      );
      if (block.rows.length)
        throw fail("This room is not available.", 403, "room_unavailable");
      let membership = (
        await c.query(
          "SELECT * FROM afterhours.online_members WHERE room_id=$1 AND profile_id=$2",
          [room.id, me.id],
        )
      ).rows[0];
      if (b.action === "join" && !membership?.active) {
        // The block check above covers everyone already at the table, so a
        // block between the newcomer and any one player stops the join.
        const live = (
          await c.query(
            "SELECT profile_id FROM afterhours.online_members WHERE room_id=$1 AND active",
            [room.id],
          )
        ).rows.map((row) => row.profile_id);
        if (room.experience_version >= 3)
          await enforceGroupCeilings(c, [me.id, ...live], {
            heat: room.intensity,
          });
        const midGame = room.status !== "waiting";
        if (midGame && !(await hasJoinRound(c)))
          throw fail(
            "This game has started. Join your friend’s next room.",
            409,
            "room_full",
          );
        if (typeof b.invite !== "string" || hash(b.invite) !== room.invite_hash)
          throw fail(
            "You need the invite link to join this room. Ask the host to send it again.",
            403,
            "invite_required",
          );
        await companionHooks.beforeJoinRoom?.(c, room, me);
        const seats = (
          await c.query(
            "SELECT seat,active FROM afterhours.online_members WHERE room_id=$1 ORDER BY seat DESC",
            [room.id],
          )
        ).rows;
        const seated = seats.filter((seat) => seat.active).length;
        if (seated >= MAX_PLAYERS)
          throw fail(
            `This room is full. A room holds up to ${MAX_PLAYERS} players.`,
            409,
            "room_full",
          );
        if (seated >= maxPlayersFor(room.mode))
          throw fail(
            room.mode === "bothsides"
              ? "Both Sides is a two-player game, and this table already has its two."
              : "This room is full.",
            409,
            "room_full",
          );
        // Joining a running game: watch the round on the table, play from the next.
        const joinedRound = room.status === "playing" ? room.round_number : 0;
        if (await hasJoinRound(c))
          await c.query(
            `INSERT INTO afterhours.online_members(room_id,profile_id,seat,joined_round) VALUES($1,$2,$3,$4) ON CONFLICT(room_id,profile_id) DO UPDATE SET active=true,seen_at=now(),joined_round=$4`,
            [room.id, me.id, (seats[0]?.seat ?? -1) + 1, joinedRound],
          );
        else
          await c.query(
            `INSERT INTO afterhours.online_members(room_id,profile_id,seat) VALUES($1,$2,$3) ON CONFLICT(room_id,profile_id) DO UPDATE SET active=true,seen_at=now()`,
            [room.id, me.id, (seats[0]?.seat ?? -1) + 1],
          );
        membership = { active: true };
        await c.query(
          "UPDATE afterhours.player_discovery SET available_until=NULL WHERE profile_id IN(SELECT profile_id FROM afterhours.online_members WHERE room_id=$1 AND active)",
          [room.id],
        );
      }
      if (!membership?.active)
        throw fail("You’re no longer at this table.", 403, "not_member");
      if (
        room.experience_version >= 3 &&
        req.headers["x-afterhours-edition"] !== "3"
      )
        throw fail(
          "Afterhours has been updated. Reload to join this table.",
          409,
          "reload_needed",
        );
      if (
        (connectionGames.includes(room.mode) ||
          (room.mode === "mix" &&
            room.game_roster?.some((game) =>
              connectionGames.includes(game),
            ))) &&
        !["2", "3"].includes(req.headers["x-afterhours-edition"])
      )
        throw fail(
          "Afterhours has been updated. Reload to play this game.",
          409,
          "reload_needed",
        );
      if (hasBothSides(room) && !clientKnowsBothSides(req.headers))
        throw fail(
          "Afterhours has been updated. Reload to play this game.",
          409,
          "reload_needed",
        );
      if (hasPartyGames(room) && !clientKnowsPartyGames(req.headers))
        throw fail(
          "Afterhours has been updated. Reload to play this game.",
          409,
          "reload_needed",
        );
      await c.query(
        "UPDATE afterhours.online_members SET seen_at=now() WHERE room_id=$1 AND profile_id=$2",
        [room.id, me.id],
      );
      const members = await membersFor(c, room.id, me.id);
      if (b.action === "continue") {
        const next = nextGameRoom(b.input);
        if (
          (hasBothSides(next) && !clientKnowsBothSides(req.headers)) ||
          (hasPartyGames(next) && !clientKnowsPartyGames(req.headers))
        )
          throw fail(
            "Afterhours has been updated. Reload to play this game.",
            409,
            "reload_needed",
          );
      }
      const result = await performAction(
        c,
        room,
        members,
        me,
        b.action,
        b.input ?? {},
      );
      if (
        !result.left &&
        !result.audio &&
        !["upload-start", "upload-chunk", "upload-cancel", "audio"].includes(
          b.action,
        )
      ) {
        await companionHooks.queueRoomWork?.(
          c,
          room,
          await membersFor(c, room.id, me.id),
        );
        return {
          ...result,
          _companionRoomId: room.id,
          _companionViewerId: me.id,
        };
      }
      return result;
    }),
  );
}
