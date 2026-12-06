import { randomUUID } from "node:crypto";
import { onlineError as fail } from "./account-auth.mjs";
import {
  pair,
  isCompanionProfile,
  recordAnswerGame,
  heatRank,
  groupAllowed,
  ceilingProblem,
  enforceGroupCeilings,
} from "./product-common.mjs";
import { roundPlayers, actorOf } from "./room-rules.mjs";
import { event } from "./product-metrics.mjs";
import { createAccountRoom } from "./create-account-room.mjs";
import { normalizeAudioMime } from "./chat-metadata.mjs";

export function closingCard(room) {
  if (room.experience_version < 3 || room.round_number < room.max_rounds)
    return false;
  const prompts = {
    chill: [
      "One small thing that made you smile tonight.",
      "A question you would enjoy next time.",
      "One surprising thing you learned tonight.",
    ],
    bold: [
      "A moment from tonight you would revisit.",
      "Something you would like to ask next time.",
      "One thing you appreciated about this conversation.",
    ],
    afterdark: [
      "Something you enjoyed sharing at your own pace.",
      "A question you feel comfortable saving for next time.",
      "One thing that helped you feel heard tonight.",
    ],
  };
  room.current_game = "lastcall";
  room.round_secret = null;
  room.current_card = {
    id: randomUUID(),
    kind: "lastcall",
    text: prompts[room.intensity][
      (new Date(room.created_at).getUTCDate() + room.round_number) % 3
    ],
  };
  return true;
}
export function closingProjection(everyone, answers, you, room = {}) {
  const members = roundPlayers(room, everyone);
  const complete =
    members.length >= 2 &&
    members.every((m) => answers.some((a) => a.profile_id === m.id));
  return {
    complete,
    choicesComplete: complete,
    responded: answers.map((a) => a.profile_id),
    yourAnswer: answers.find((a) => a.profile_id === you)?.answer ?? null,
    choices: complete
      ? answers.map((a) => ({ id: a.profile_id, answer: a.answer }))
      : [],
  };
}
export function productProjection(room, you) {
  const x = room.extras ?? {},
    p = x.moodProposal;
  return {
    version: room.experience_version,
    nightId: room.night_id,
    preset: x.preset ?? "custom",
    warmup: x.warmup === true,
    ready: x.ready ?? [],
    recap: x.recap ?? null,
    revealAt: x.reveal?.round === room.round_number ? x.reveal.at : null,
    revealKind: x.reveal?.round === room.round_number ? x.reveal.kind : null,
    rematchYours: x.rematch?.votes?.includes(you) ?? false,
    rematchMode: x.rematch?.plans?.[you] ?? room.mode,
    rematchRoomId: x.rematch?.roomId ?? null,
    followUp: x.followUp === true,
    moodProposal: p
      ? {
          id: p.id,
          heat: p.heat,
          deep: p.deep,
          voted: p.votes?.includes(you) ?? false,
        }
      : null,
    moodNotice: x.moodNotice ?? null,
    storyRequest:
      (x.storyRequests ?? []).find(
        (s) => s.to === you && !s.resolved && s.round === room.round_number,
      ) ?? null,
  };
}
export async function recordRound(
  c,
  room,
  members,
  result,
  answers,
  skipped = false,
) {
  if (room.experience_version < 3) return;
  const x = (room.extras ??= {});
  x.recorded ??= [];
  if (x.recorded.includes(room.round_number)) return;
  x.recorded.push(room.round_number);
  const qualifying =
    !skipped &&
    answers.some((a) => a.answer.type !== "pass") &&
    result.complete;
  if (!qualifying || room.current_game === "lastcall") return;
  x.recap ??= {
    rounds: 0,
    games: [],
    matches: 0,
    together: 0,
    correct: 0,
    guesses: 0,
  };
  x.recap.rounds++;
  if (!x.recap.games.includes(room.current_game))
    x.recap.games.push(room.current_game);
  if (!result.outcome?.passed && room.current_game === "together") {
    x.recap.together++;
    if (result.outcome?.matched) x.recap.matches++;
  }
  // Mind Meld: how often the table landed on the same word.
  if (!result.outcome?.passed && room.current_game === "meld") {
    x.recap.melds = (x.recap.melds ?? 0) + 1;
    if (result.outcome?.matched)
      x.recap.meldMatches = (x.recap.meldMatches ?? 0) + 1;
  }
  // Who Said It?: every guess counts, like the other guessing games.
  if (!result.outcome?.passed && room.current_game === "whosaid") {
    const scores = result.outcome?.scores ?? [];
    x.recap.guesses += scores.reduce((sum, s) => sum + s.of, 0);
    x.recap.correct += scores.reduce((sum, s) => sum + s.right, 0);
  }
  if (
    !result.outcome?.passed &&
    ["knowme", "lies"].includes(room.current_game)
  ) {
    // Every guesser counts, not just the first.
    const guessers = result.outcome?.guessers;
    x.recap.guesses += guessers?.length ?? 1;
    x.recap.correct += guessers
      ? guessers.filter((g) => g.right).length
      : result.outcome?.guessedRight
        ? 1
        : 0;
  }
  for (const [i, m] of members.entries())
    if (!m.isCompanion && !isCompanionProfile(m))
      await event(
        c,
        "qualifying_round",
        `${room.night_id}:round:${room.round_number}:${i}`,
        m.id,
        room.night_id,
        { game: room.current_game, round: room.round_number },
      );
}
export async function finishNight(c, room, members) {
  if (room.experience_version < 3) return;
  const ids = pair(members.map((m) => m.id));
  const plan = {
    mode: room.mode,
    heat: room.intensity,
    deep: room.deep,
    rounds: room.max_rounds,
    edition: 3,
    preset: room.extras?.preset ?? "custom",
  };
  // Regulars and night history belong to pairs, so only a two-player night
  // is written to them. A bigger night still keeps its recap and metrics.
  if (ids.length === 2) {
    await c.query(
      "INSERT INTO afterhours.nights(id,first_id,second_id,plan,recap) VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING",
      [room.night_id, ...ids, plan, room.extras?.recap ?? {}],
    );
    await c.query(
      "UPDATE afterhours.regulars SET plan=$3,recap=$4,last_played_at=now() WHERE first_id=$1 AND second_id=$2",
      [...ids, plan, room.extras?.recap ?? {}],
    );
  }
  for (const [i, m] of members.entries())
    if (!m.isCompanion && !isCompanionProfile(m))
      await event(
        c,
        "night_finished",
        `${room.night_id}:finish:${i}`,
        m.id,
        room.night_id,
        {
          rounds: room.extras?.recap?.rounds ?? 0,
          ended: room.extras?.early ? "early" : "all rounds",
        },
      );
}
export async function insertRoomText(c, room, me, text, extra = {}) {
  const message = {
    id: randomUUID(),
    clientMessageId: randomUUID(),
    authorId: me.id,
    author: me.display_name,
    authorAvatar: me.avatar,
    authorColor: me.color,
    ...(isCompanionProfile(me)
      ? { authorIsCompanion: true, authorCompanionKey: me.companion_key }
      : {}),
    time: Date.now(),
    round: room.round_number,
    type: "text",
    text,
    ...extra,
  };
  await c.query(
    "INSERT INTO afterhours.online_messages(id,room_id,author_id,client_message_id,metadata) VALUES($1,$2,$3,$4,$5)",
    [message.id, room.id, me.id, message.clientMessageId, message],
  );
  await c.query(
    "DELETE FROM afterhours.online_messages WHERE room_id=$1 AND id IN(SELECT id FROM afterhours.online_messages WHERE room_id=$1 ORDER BY created_at DESC,id DESC OFFSET 120)",
    [room.id],
  );
  return message;
}
export async function nightAction(c, room, members, me, action, input, result) {
  if (room.experience_version < 3) return false;
  const x = (room.extras ??= {});
  if (
    [
      "reaction",
      "story-response",
      "follow-up",
      "ready",
      "mood",
      "mood-vote",
      "finish-early",
      "lastcall-answer",
      "rematch",
      "rate-night",
    ].includes(action) &&
    action !== "rematch" &&
    action !== "rate-night" &&
    input.round !== room.round_number
  )
    throw fail("This round has changed.", 409);
  // `members` here are the people playing this round. Someone who joined during
  // it watches, and takes part from the next card.
  if (
    room.status === "playing" &&
    [
      "reaction",
      "story-response",
      "follow-up",
      "ready",
      "mood",
      "mood-vote",
      "lastcall-answer",
    ].includes(action) &&
    !members.some((m) => m.id === me.id)
  )
    throw fail(
      "You’ll join in from the next card. For now, watch this one.",
      403,
    );
  if (action === "lastcall-answer") {
    if (room.status !== "playing" || room.current_game !== "lastcall")
      throw fail("Last call is not open.", 409);
    let answer;
    if (input.answer?.type === "pass") answer = { type: "pass" };
    else if (
      input.answer?.type === "done" &&
      typeof input.answer.text === "string" &&
      input.answer.text.length <= 140
    )
      answer = { type: "done", text: input.answer.text.trim() };
    else if (input.answer?.type === "voice") {
      const a = input.answer,
        mime = normalizeAudioMime(a.mime);
      if (
        !mime ||
        !Number.isFinite(a.duration) ||
        a.duration < 0.2 ||
        a.duration > 30 ||
        typeof a.audio !== "string" ||
        a.audio.length > 1400000 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(a.audio)
      )
        throw fail("Keep Last call voice notes to 30 seconds and 1 MB.");
      const bytes = Buffer.from(a.audio, "base64");
      if (!bytes.length || bytes.length > 1048576)
        throw fail("This note is too large.");
      answer = {
        type: "voice",
        audio: bytes.toString("base64"),
        mime,
        duration: a.duration,
      };
    } else
      throw fail("Write up to 140 characters, record a short note, or pass.");
    const old = (
      await c.query(
        "SELECT answer FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2 AND profile_id=$3",
        [room.id, room.round_number, me.id],
      )
    ).rows[0]?.answer;
    if (
      old &&
      (old.type !== answer.type ||
        old.text !== answer.text ||
        old.audio !== answer.audio)
    )
      throw fail("Your Last call answer is locked.", 409);
    await c.query(
      "INSERT INTO afterhours.online_answers(room_id,round_number,profile_id,answer) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [room.id, room.round_number, me.id, answer],
    );
    await recordAnswerGame(c, room, me.id);
  } else if (action === "reaction") {
    if (
      !result.complete ||
      result.outcome?.passed ||
      room.current_game === "lastcall"
    )
      throw fail("Reactions open after a shared reveal.", 409);
    if (
      !["No way", "Ha", "Respect", "Same", "Tell me more"].includes(input.kind)
    )
      throw fail("Choose a reaction.");
    // "Same" is for an answer someone else at the table also gave.
    const mine = result.choices?.find((a) => a.id === me.id)?.answer;
    const same =
      mine?.type === "choice" &&
      result.choices.some(
        (a) =>
          a.id !== me.id &&
          a.answer.type === "choice" &&
          a.answer.value === mine.value,
      );
    if (input.kind === "Same" && !same)
      throw fail("This reaction is for a shared answer.");
    x.reactions ??= [];
    const key = `${room.round_number}:${me.id}:${input.kind}`;
    if (x.reactions.includes(key)) return true;
    if (
      x.reactions.filter((k) => k.startsWith(`${room.round_number}:${me.id}:`))
        .length >= 4
    )
      throw fail("Let this reveal breathe.", 429);
    // The person a "Tell me more" is for: whoever the card was about, otherwise
    // the only other player, or whoever the reactor picks in a bigger room.
    let peer = null;
    if (input.kind === "Tell me more") {
      const others = members.filter((m) => m.id !== me.id);
      const subject = ["truth", "lies", "knowme"].includes(room.current_game)
        ? actorOf(room, members)
        : null;
      peer =
        subject && subject.id !== me.id
          ? subject
          : others.length === 1
            ? others[0]
            : others.find((m) => m.id === input.to);
      if (!peer) throw fail("Choose who you would like to hear it from.");
    }
    x.reactions.push(key);
    if (peer) {
      x.storyRequests ??= [];
      x.storyRequests.push({
        id: randomUUID(),
        from: me.id,
        to: peer.id,
        round: room.round_number,
        resolved: false,
      });
    }
    await insertRoomText(
      c,
      room,
      me,
      input.kind === "Tell me more"
        ? "Would you like to tell me the story?"
        : `Reacted: ${input.kind}`,
      { reaction: input.kind },
    );
    if (!isCompanionProfile(me))
      await event(
        c,
        "reaction_sent",
        `${room.night_id}:reaction:${room.round_number}:${members.findIndex((m) => m.id === me.id)}:${input.kind}`,
        null,
        room.night_id,
        { kind: input.kind },
      );
  } else if (action === "story-response") {
    const s = x.storyRequests?.find(
      (r) =>
        r.id === input.id && r.to === me.id && r.round === room.round_number,
    );
    if (!s || s.resolved) throw fail("This story request has ended.", 409);
    if (!["voice", "text", "pass"].includes(input.choice))
      throw fail("Choose a reply.");
    s.resolved = true;
    await insertRoomText(
      c,
      room,
      me,
      input.choice === "pass"
        ? "Maybe another time."
        : input.choice === "voice"
          ? "I’ll share it by voice."
          : "I’ll type the story.",
    );
  } else if (action === "follow-up") {
    if (
      !result.complete ||
      room.current_game !== "rather" ||
      result.choices.some((a) => a.answer.type === "pass") ||
      new Set(result.choices.map((a) => a.answer.value)).size < 2
    )
      throw fail("This follow-up opens after different choices.", 409);
    x.followUp = true;
  } else if (action === "ready") {
    if (!result.complete) throw fail("Wait for the reveal first.", 409);
    x.ready ??= [];
    if (!x.ready.includes(me.id)) x.ready.push(me.id);
  } else if (action === "finish-early") {
    if (room.status !== "playing" || room.current_game === "lastcall")
      throw fail("This night is already closing.", 409);
    x.early = true;
    room.round_number = room.max_rounds;
    closingCard(room);
    x.ready = [];
  } else if (action === "mood") {
    if (room.status !== "playing" || room.current_game === "lastcall")
      throw fail("Start a new night to change the mood.", 409);
    if (!(input.heat in heatRank) || typeof input.deep !== "boolean")
      throw fail("Choose a mood and depth.");
    const lower =
      heatRank[input.heat] <= heatRank[room.intensity] &&
      (!input.deep || room.deep);
    if (lower) {
      room.intensity = input.heat;
      room.deep = input.deep;
      delete x.moodProposal;
      x.moodNotice = `Next card: ${input.heat === "afterdark" ? "After dark" : input.heat === "bold" ? "Bold" : "Chill"}${input.deep ? " · Go deeper" : ""}`;
    } else {
      if ((x.moodCooldown ?? 0) > room.round_number)
        throw fail("Enjoy a few more rounds at this mood first.", 409);
      const people = await groupAllowed(
        c,
        members.map((m) => m.id),
      );
      if (ceilingProblem(people, x.familiar === true, input.heat))
        throw fail("That mood is above one of your play preferences.", 409);
      x.moodProposal = {
        id: randomUUID(),
        heat: input.heat,
        deep: input.deep,
        votes: [me.id],
      };
    }
  } else if (action === "mood-vote") {
    const p = x.moodProposal;
    if (!p || input.proposalId !== p.id || typeof input.yes !== "boolean")
      throw fail("This mood proposal has ended.", 409);
    if (!input.yes) {
      delete x.moodProposal;
      x.moodCooldown = room.round_number + 5;
      x.moodNotice = "Keeping the current mood.";
    } else {
      if (!p.votes.includes(me.id)) p.votes.push(me.id);
      if (members.every((m) => p.votes.includes(m.id))) {
        const people = await groupAllowed(
          c,
          members.map((m) => m.id),
        );
        if (ceilingProblem(people, x.familiar === true, p.heat))
          throw fail("A play preference has changed. Keep it lighter.", 409);
        room.intensity = p.heat;
        room.deep = p.deep;
        delete x.moodProposal;
        x.moodNotice =
          members.length === 2
            ? "You both agreed. The next card will use the new mood."
            : "Everyone agreed. The next card will use the new mood.";
      }
    }
  } else if (action === "rematch") {
    if (room.status !== "finished" || typeof input.yes !== "boolean")
      throw fail("Finish this night before dealing another.", 409);
    if (members.length !== 2)
      throw fail(
        "Dealing again is for two players. The host can set up another game for everyone here.",
        409,
      );
    await groupAllowed(
      c,
      members.map((m) => m.id),
    );
    x.rematch ??= { votes: [] };
    if (x.rematch.roomId) return true;
    const mode = input.mode ?? room.mode;
    if (
      ![
        "mix",
        "rather",
        "never",
        "likely",
        "truth",
        "lies",
        "knowme",
        "together",
        "bothsides",
        "takes",
        "meld",
        "whosaid",
        "rank",
      ].includes(mode)
    )
      throw fail("Choose a deck for the next eight.");
    x.rematch.plans ??= {};
    if (!input.yes) {
      x.rematch.votes = x.rematch.votes.filter((id) => id !== me.id);
    } else {
      if (!x.rematch.votes.includes(me.id)) x.rematch.votes.push(me.id);
      x.rematch.plans[me.id] = mode;
    }
    if (
      x.rematch.votes.length === 2 &&
      members.every((m) => x.rematch.plans[m.id] === mode)
    ) {
      await enforceGroupCeilings(
        c,
        members.map((m) => m.id),
        {
          heat: room.intensity,
        },
      );
      const { room: next } = await createAccountRoom(
        c,
        room.host_profile_id,
        {
          mode,
          heat: room.intensity,
          deep: room.deep,
          rounds: 8,
          edition: 3,
        },
        members.find((m) => m.id !== room.host_profile_id).id,
      );
      x.rematch.roomId = next.id;
    }
  } else if (action === "rate-night") {
    if (
      room.status !== "finished" ||
      !["good", "okay", "not-for-me"].includes(input.rating)
    )
      throw fail("Choose a night rating.");
    await event(
      c,
      "night_rating",
      `${room.night_id}:rating:${members.findIndex((m) => m.id === me.id)}`,
      null,
      room.night_id,
      { rating: input.rating },
    );
  } else return false;
  return true;
}
