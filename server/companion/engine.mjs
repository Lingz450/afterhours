import { createHash, randomUUID } from "node:crypto";
import { getPersona } from "../companions/index.mjs";
import { companionConfigured, companionMocked } from "./config.mjs";
import {
  nextCompanionMove,
  fallbackCompanionMove,
  normalizeCompanionMove,
  buildCompanionPrompt,
} from "./planner.mjs";
import { generateCompanion } from "./anthropic.mjs";
import { reserveBudget, settleBudget } from "./budget.mjs";
import { classifyPlayerSafety, inspectOutput } from "./safety.mjs";
import {
  splitBubbles,
  typingDelay,
  resetMood,
  updateMood,
  polishReply,
  moodAfterReveal,
} from "./style.mjs";
import {
  retrieveMemories,
  saveExtractedMemories,
  refreshPlayerModel,
  memoryCanCommit,
} from "./memory.mjs";
import { daily } from "../community-api.mjs";
import { sizeProblem } from "../room-rules.mjs";
import { companionProductMoves } from "./product-moves.mjs";

const digest = (s) => createHash("sha256").update(String(s)).digest("hex");
const ai = (m) => m.isCompanion === true || m.is_companion === true;
const SUPPORT = [
  {
    label: "Find confidential support near you",
    url: "https://findahelpline.com/",
  },
];
export function jobKeyFor(room, companionId, kind, version = "0", suffix = "") {
  const persistent = ["chat", "opener", "memory", "nudge"].includes(kind);
  return digest(
    [
      room.night_id,
      persistent ? "night" : room.round_number,
      persistent ? "" : (room.current_card?.id ?? "choose"),
      companionId,
      kind,
      version,
      suffix,
    ].join(":"),
  );
}
export function bubbleId(jobId, index = 0) {
  const hex = digest(`${jobId}:${index}`).slice(0, 32);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20)}`;
}
export function jobStillValid(job, room, members) {
  if (
    !room ||
    ["closed"].includes(room.status) ||
    job.night_id !== room.night_id ||
    !members.some((m) => m.id === job.companion_id)
  )
    return false;
  // A new human seat must invalidate an in-flight private-pair reply before
  // it can appear in a group, even when the card and round have not changed.
  if (job.payload?.versions) {
    const humans = members
      .filter((m) => !ai(m))
      .map((m) => m.id)
      .sort();
    if (
      JSON.stringify(humans) !==
      JSON.stringify(Object.keys(job.payload.versions).sort())
    )
      return false;
  }
  if (job.kind === "memory") return true;
  return (
    job.round_number === room.round_number &&
    (job.payload?.cardId ?? null) === (room.current_card?.id ?? null)
  );
}
export function publicRoomContext(v) {
  const cleanAnswer = (a) =>
    a ? { type: a.type, value: a.value, text: a.text } : null;
  return {
    id: v.id,
    you: v.you,
    phase: v.phase,
    game: v.game,
    companion: v.companion ? { status: v.companion.status } : null,
    round: v.round,
    heat: v.heat,
    deep: v.deep,
    turnId: v.turnId,
    players: v.players,
    members: (v.members ?? []).map((m) => ({
      id: m.id,
      name: m.name,
      isCompanion: ai(m),
    })),
    prompt: v.prompt
      ? {
          id: v.prompt.id,
          kind: v.prompt.kind,
          text: v.prompt.text,
          options: v.prompt.options,
          followUp: v.prompt.followUp,
        }
      : null,
    yourAnswer: cleanAnswer(v.yourAnswer),
    yourReflection: cleanAnswer(v.yourReflection),
    responded: v.responded,
    reflectionResponded: v.reflectionResponded,
    complete: v.complete,
    choicesComplete: v.choicesComplete,
    outcome: v.outcome,
    choices: (v.choices ?? []).map((x) => ({
      id: x.id,
      answer: cleanAnswer(x.answer),
    })),
    reflections: v.reflections,
    lines: v.lines,
    yourLine: v.yourLine,
    messages: (v.messages ?? []).slice(-14).map((m) => ({
      id: m.id,
      authorId: m.authorId,
      author: m.author,
      type: m.type,
      text:
        m.type === "text"
          ? String(m.text ?? "").slice(0, 1000)
          : "[voice note: audio is not available to the companion]",
      time: m.time,
    })),
    product: v.product
      ? {
          ready: v.product.ready ?? [],
          revealAt: v.product.revealAt,
          moodProposal: v.product.moodProposal,
          storyRequest: v.product.storyRequest,
        }
      : null,
  };
}
async function transaction(pool, fn) {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    await c.query("SET LOCAL statement_timeout='5000ms'");
    const value = await fn(c);
    await c.query("COMMIT");
    return value;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
async function saveStatus(c, room, fields) {
  room.extras ??= {};
  room.extras.companion = { ...room.extras.companion, ...fields };
  await c.query("UPDATE afterhours.online_rooms SET extras=$2 WHERE id=$1", [
    room.id,
    room.extras,
  ]);
}
async function enqueue(
  c,
  room,
  member,
  owner,
  versions,
  kind,
  payload,
  suffix = "",
) {
  const version = digest(JSON.stringify(versions));
  await c.query(
    `INSERT INTO afterhours.companion_actions(room_id,companion_id,profile_id,night_id,round_number,kind,job_key,payload,due_at)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,now()) ON CONFLICT(job_key) DO UPDATE SET status='pending',payload=excluded.payload,due_at=now(),lease_until=NULL,lease_token=NULL,attempts=0,finished_at=NULL WHERE companion_actions.status='cancelled' AND companion_actions.kind IN('answer','ready','mood-vote','story-response','rematch','reaction-mark')`,
    [
      room.id,
      member.id,
      owner,
      room.night_id,
      room.round_number,
      kind,
      jobKeyFor(room, member.id, kind, version, suffix),
      { cardId: room.current_card?.id ?? null, versions, ...payload },
    ],
  );
}
export function createCompanionHooks({
  performAction,
  membersFor,
  snapshot,
  generate = generateCompanion,
  clock = Date.now,
  random = Math.random,
}) {
  async function queueRoomWork(c, room, members) {
    const member = members.find(ai);
    if (!member || !companionConfigured()) return;
    const key = member.companionKey ?? member.companion_key;
    if (!getPersona(key)) return;
    const humans = members.filter((m) => !ai(m));
    if (!humans.length) return;
    await c.query(
      `INSERT INTO afterhours.companion_relationships(profile_id,companion_key) SELECT id,$2 FROM afterhours.profiles WHERE id=ANY($1::uuid[]) AND NOT is_companion ON CONFLICT DO NOTHING`,
      [humans.map((m) => m.id), key],
    );
    const relationships = (
      await c.query(
        "SELECT * FROM afterhours.companion_relationships WHERE profile_id=ANY($1::uuid[]) AND companion_key=$2",
        [humans.map((m) => m.id), key],
      )
    ).rows;
    if (relationships.some((r) => r.blocked_at)) {
      await saveStatus(c, room, {
        key,
        profileId: member.id,
        status: "paused",
        error: "A player has blocked this companion.",
      });
      return;
    }
    const versions = Object.fromEntries(
      relationships
        .sort((a, b) => a.profile_id.localeCompare(b.profile_id))
        .map((r) => [r.profile_id, r.memory_generation]),
    );
    const state = publicRoomContext(await snapshot(c, room, member.id));
    const owner = humans.some((m) => m.id === room.host_profile_id)
      ? room.host_profile_id
      : humans[0].id;
    const descriptor = nextCompanionMove(state);
    for (const move of companionProductMoves(state, {
      noFlirt: room.extras?.companion?.noFlirt,
      rematch: room.extras?.rematch,
    })) {
      await enqueue(
        c,
        room,
        member,
        owner,
        versions,
        move.kind,
        { personaKey: key, move: { action: move.action, input: move.input } },
        `${move.suffix}:${JSON.stringify(move.input)}`,
      );
      if (move.action === "story-response")
        await enqueue(
          c,
          room,
          member,
          owner,
          versions,
          "story-chat",
          { personaKey: key, requestId: move.input.id },
          move.suffix,
        );
    }
    if (descriptor)
      await enqueue(
        c,
        room,
        member,
        owner,
        versions,
        "answer",
        {
          action: descriptor.action,
          personaKey: key,
        },
        descriptor.action,
      );
    if (state.phase === "reveal" && !state.product?.ready?.includes(member.id))
      await enqueue(c, room, member, owner, versions, "ready", {
        personaKey: key,
        deliveryAt: clock() + 2500,
      });
    const messages = state.messages.filter((m) =>
      humans.some((h) => h.id === m.authorId),
    );
    const latest = messages.at(-1);
    // Classification can examine a player's private text locally; it is never
    // forwarded to the companion before the ordinary shared reveal.
    const written = (
      await c.query(
        "SELECT profile_id,answer->>'text' AS text FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2 AND profile_id=ANY($3::uuid[])",
        [room.id, room.round_number, humans.map((h) => h.id)],
      )
    ).rows;
    const flagged = written
      .map((a) => ({ ...a, safety: classifyPlayerSafety(a.text) }))
      .find((a) => a.safety.pause || a.safety.review);
    const safety = flagged?.safety ?? classifyPlayerSafety(latest?.text ?? "");
    if (safety.pause || safety.review) {
      await enqueue(
        c,
        room,
        member,
        flagged?.profile_id ?? latest.authorId,
        versions,
        "chat",
        { personaKey: key, sourceMessageId: latest?.id, safety },
        flagged
          ? `safety:${room.round_number}:${flagged.profile_id}`
          : latest.id,
      );
      await saveStatus(c, room, {
        key,
        profileId: member.id,
        status: "paused",
        error: safety.message,
      });
      await c.query(
        "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE room_id=$1 AND coalesce(payload->'safety'->>'pause','false')<>'true' AND coalesce(payload->'safety'->>'review','false')<>'true' AND status IN('pending','processing','prepared')",
        [room.id],
      );
      return;
    }
    if (latest)
      await enqueue(
        c,
        room,
        member,
        latest.authorId,
        versions,
        "chat",
        { personaKey: key, sourceMessageId: latest.id },
        latest.id,
      );
    else if (state.round <= 1)
      await enqueue(
        c,
        room,
        member,
        owner,
        versions,
        "opener",
        { personaKey: key },
        "hello",
      );
    if (state.phase === "reveal" && random() < 0.55) {
      await enqueue(c, room, member, owner, versions, "reaction", {
        personaKey: key,
      });
      if (!state.outcome?.passed && state.game !== "lastcall")
        await enqueue(c, room, member, owner, versions, "reaction-mark", {
          personaKey: key,
          move: {
            action: "reaction",
            input: {
              round: state.round,
              kind: state.outcome?.matched ? "Same" : "Respect",
            },
          },
        });
    }
    const completed = room.extras?.recorded?.length ?? 0;
    if (state.phase === "finished" || (completed > 0 && completed % 8 === 0)) {
      for (const rel of relationships.filter((r) => r.memory_enabled))
        await enqueue(
          c,
          room,
          member,
          rel.profile_id,
          versions,
          "memory",
          { personaKey: key },
          `${rel.profile_id}:${state.phase === "finished" ? "end" : Math.floor(completed / 8)}`,
        );
      if (
        state.phase === "finished" &&
        room.extras?.companion?.countedNight !== room.night_id
      ) {
        await c.query(
          "UPDATE afterhours.companion_relationships SET nights_played=nights_played+1,last_played=now(),rapport=least(100,rapport+1) WHERE profile_id=ANY($1::uuid[]) AND companion_key=$2",
          [humans.map((m) => m.id), key],
        );
        await saveStatus(c, room, { countedNight: room.night_id });
      }
    }
    await c.query(
      "UPDATE afterhours.online_members SET seen_at=now(),typing_at=CASE WHEN EXISTS(SELECT 1 FROM afterhours.companion_actions a WHERE a.room_id=$1 AND a.companion_id=$2 AND a.kind IN('chat','opener','reaction') AND a.status='prepared') THEN now() ELSE NULL END WHERE room_id=$1 AND profile_id=$2",
      [room.id, member.id],
    );
    const waiting = (
      await c.query(
        "SELECT kind,status FROM afterhours.companion_actions WHERE room_id=$1 AND status IN('pending','processing','prepared') AND night_id=$2 ORDER BY CASE WHEN kind='answer' THEN 0 ELSE 1 END,due_at LIMIT 1",
        [room.id, room.night_id],
      )
    ).rows[0];
    const previous = room.extras?.companion ?? {};
    if (safety.respectBoundary) await saveStatus(c, room, { noFlirt: true });
    if (state.choicesComplete && previous.summaryRound !== room.round_number) {
      const moment = {
        round: room.round_number,
        game: state.game,
        prompt: state.prompt?.text?.slice(0, 180),
        choices: state.choices.map((v) => ({
          id: v.id,
          answer: v.answer?.type === "voice" ? { type: "voice" } : v.answer,
        })),
      };
      await saveStatus(c, room, {
        summaryRound: room.round_number,
        summary: [...(previous.summary ?? []), moment].slice(-4),
        ...(() => {
          const r = moodAfterReveal(
            previous.mood,
            state.outcome,
            member.id,
            previous.moodMisses ?? 0,
          );
          return { mood: r.mood, moodMisses: r.misses };
        })(),
      });
    }
    if (latest && latest.id !== previous.moodMessage) {
      const warm = /\b(thanks|love|fun|haha|lol)\b|[😂❤]/iu.test(latest.text);
      const boundary = safety.respectBoundary;
      await saveStatus(c, room, {
        moodMessage: latest.id,
        mood: updateMood(room.extras?.companion?.mood, {
          warmth: warm ? 0.2 : 0,
          playfulness: boundary ? -0.4 : warm ? 0.1 : 0,
          energy: latest.text.length > 100 ? 0.1 : -0.05,
        }),
      });
    }
    const lastAt = latest ? new Date(latest.time).getTime() : NaN;
    if (
      Number.isFinite(lastAt) &&
      clock() - lastAt > 120000 &&
      state.phase !== "finished" &&
      !previous.quietNudged
    ) {
      await enqueue(
        c,
        room,
        member,
        owner,
        versions,
        "nudge",
        { personaKey: key },
        "quiet",
      );
      await saveStatus(c, room, { quietNudged: true });
    }
    if (!["limit", "paused"].includes(previous.status))
      await saveStatus(c, room, {
        key,
        profileId: member.id,
        status: waiting
          ? waiting.kind === "answer"
            ? "thinking"
            : "typing"
          : "idle",
        error: null,
        mood: room.extras?.companion?.mood ?? resetMood(),
      });
  }
  async function claim(pool, roomId, actorId) {
    return transaction(pool, async (c) => {
      if (
        !(
          await c.query(
            "SELECT pg_try_advisory_xact_lock(hashtextextended($1,0)) AS locked",
            [`companion:${roomId}`],
          )
        ).rows[0]?.locked
      )
        return null;
      const membership = (
        await c.query(
          "SELECT 1 FROM afterhours.online_members m JOIN afterhours.profiles p ON p.id=m.profile_id WHERE m.room_id=$1 AND m.profile_id=$2 AND m.active AND NOT p.is_companion AND p.disabled_at IS NULL AND NOT p.review_hold",
          [roomId, actorId],
        )
      ).rows.length;
      if (!membership) return null;
      // An uncertain provider request is never reissued. Expired processing
      // leases fall back or cancel instead of spending again after a crash.
      await c.query(
        "UPDATE afterhours.companion_actions SET status='pending',due_at=now(),lease_until=NULL WHERE room_id=$1 AND status='processing' AND lease_until<now() AND attempts<3",
        [roomId],
      );
      const row = (
        await c.query(
          "SELECT * FROM afterhours.companion_actions a WHERE room_id=$1 AND status IN('pending','prepared') AND due_at<=now() AND (kind<>'ready' OR NOT EXISTS(SELECT 1 FROM afterhours.companion_actions s WHERE s.room_id=a.room_id AND s.night_id=a.night_id AND s.round_number=a.round_number AND s.kind='story-chat' AND s.status IN('pending','processing','prepared'))) ORDER BY CASE WHEN kind IN('mood-vote','story-response','rematch','reaction-mark') THEN -1 WHEN kind='answer' THEN 0 WHEN kind='ready' THEN 1 ELSE 2 END,due_at,id FOR UPDATE SKIP LOCKED LIMIT 1",
          [roomId],
        )
      ).rows[0];
      if (!row) return null;
      const prepared = row.status === "prepared";
      const token = randomUUID();
      await c.query(
        "UPDATE afterhours.companion_actions SET status='processing',attempts=attempts+1,lease_token=$2,lease_until=now()+interval '45 seconds' WHERE id=$1",
        [row.id, token],
      );
      return { ...row, lease_token: token, prepared };
    });
  }
  async function contextFor(pool, job) {
    return transaction(pool, async (c) => {
      const room = (
        await c.query(
          "SELECT * FROM afterhours.online_rooms WHERE id=$1 AND expires_at>now()",
          [job.room_id],
        )
      ).rows[0];
      if (!room) return null;
      const members = await membersFor(c, room.id, job.companion_id);
      if (!jobStillValid(job, room, members)) return null;
      const rels = (
        await c.query(
          "SELECT * FROM afterhours.companion_relationships WHERE profile_id=ANY($1::uuid[]) AND companion_key=$2",
          [Object.keys(job.payload.versions), job.payload.personaKey],
        )
      ).rows;
      if (
        rels.length !== Object.keys(job.payload.versions).length ||
        rels.some(
          (r) =>
            r.blocked_at ||
            r.memory_generation !== job.payload.versions[r.profile_id],
        )
      )
        return null;
      const owner = rels.find((r) => r.profile_id === job.profile_id);
      const memory = await retrieveMemories(
        c,
        job.profile_id,
        job.payload.personaKey,
        {
          group: members.filter((m) => !ai(m)).length > 1,
          text: room.current_card?.text ?? "",
        },
      );
      const view = publicRoomContext(await snapshot(c, room, job.companion_id));
      if (job.kind === "chat" && job.payload.sourceMessageId) {
        const at = view.messages.findIndex(
          (m) => m.id === job.payload.sourceMessageId,
        );
        if (at < 0 && !job.payload.safety) return null;
        if (at >= 0) view.messages = view.messages.slice(0, at + 1);
      }
      view.tonightSoFar = room.extras?.companion?.summary ?? [];
      if (job.kind === "memory") {
        view.messages = view.messages.filter(
          (m) =>
            m.authorId === job.profile_id &&
            Number(m.time) >= new Date(owner.memory_since).getTime(),
        );
        view.choices = view.choices.filter((v) => v.id === job.profile_id);
        view.reflections = [];
        view.tonightSoFar = [];
        view.yourAnswer = null;
        view.yourReflection = null;
      }
      return {
        room,
        view,
        memory,
        owner,
        persona: getPersona(job.payload.personaKey),
      };
    });
  }
  async function finish(pool, job, context, prepared) {
    return transaction(pool, async (c) => {
      const room = (
        await c.query(
          "SELECT * FROM afterhours.online_rooms WHERE id=$1 FOR UPDATE",
          [job.room_id],
        )
      ).rows[0];
      const members = room
        ? await membersFor(c, room.id, job.companion_id)
        : [];
      const versions = (
        await c.query(
          "SELECT profile_id,memory_generation,blocked_at FROM afterhours.companion_relationships WHERE profile_id=ANY($1::uuid[]) AND companion_key=$2 ORDER BY profile_id FOR UPDATE",
          [Object.keys(job.payload.versions), job.payload.personaKey],
        )
      ).rows;
      const liveJob = (
        await c.query(
          "SELECT * FROM afterhours.companion_actions WHERE id=$1 AND lease_token=$2 AND status='processing' FOR UPDATE",
          [job.id, job.lease_token],
        )
      ).rows[0];
      if (!liveJob) return;
      if (
        !jobStillValid(job, room, members) ||
        versions.length !== Object.keys(job.payload.versions).length ||
        versions.some(
          (r) =>
            r.blocked_at ||
            r.memory_generation !== job.payload.versions[r.profile_id],
        )
      ) {
        await c.query(
          "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE id=$1",
          [job.id],
        );
        return;
      }
      if (
        !prepared ||
        (room.extras?.companion?.status === "paused" && !prepared.pause)
      ) {
        await c.query(
          "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE id=$1",
          [job.id],
        );
        return;
      }
      const profile = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE id=$1 AND is_companion",
          [job.companion_id],
        )
      ).rows[0];
      if (!profile) return;
      // The mood may have changed while the model or typing delay ran.
      // Recheck text at delivery against the current ceiling and boundaries.
      const permitted = (text) =>
        inspectOutput(text, { heat: room.intensity }).ok &&
        !(
          room.extras?.companion?.noFlirt &&
          /\b(?:kiss(?:ing)?|flirt\w*|sexy|gorgeous|love you|date you)\b/i.test(
            text,
          )
        );
      if (prepared.bubbles && !prepared.pause)
        prepared.bubbles = prepared.bubbles.map((text) =>
          permitted(text) ? text : "We can keep this friendly. Your turn.",
        );
      if (
        prepared.move?.input?.answer?.text &&
        !permitted(prepared.move.input.answer.text)
      )
        prepared.move.input.answer = { type: "pass" };
      if (prepared.memories) {
        if (memoryCanCommit(context.owner, context.memory.generation)) {
          await saveExtractedMemories(
            c,
            job.profile_id,
            job.payload.personaKey,
            context.memory.generation,
            prepared.memories,
            { roomId: room.id, round: job.round_number },
          );
          await refreshPlayerModel(
            c,
            job.profile_id,
            job.payload.personaKey,
            context.memory.generation,
          );
        }
      } else if (!job.prepared && prepared.deliveryAt > clock()) {
        await c.query(
          "UPDATE afterhours.companion_actions SET status='prepared',payload=$2,due_at=$3,lease_until=NULL WHERE id=$1",
          [job.id, { ...job.payload, prepared }, new Date(prepared.deliveryAt)],
        );
        if (prepared.bubbles)
          await c.query(
            "UPDATE afterhours.online_members SET typing_at=now() WHERE room_id=$1 AND profile_id=$2",
            [room.id, profile.id],
          );
        return;
      } else if (prepared.move) {
        const view = publicRoomContext(await snapshot(c, room, profile.id));
        const due =
          prepared.move.action === "ready"
            ? view.phase === "reveal"
            : prepared.move.action === "reaction"
              ? view.phase === "reveal" &&
                !view.outcome?.passed &&
                view.game !== "lastcall"
              : companionProductMoves(view, {
                  noFlirt: room.extras?.companion?.noFlirt,
                  rematch: room.extras?.rematch,
                }).some(
                  (m) =>
                    m.action === prepared.move.action &&
                    JSON.stringify(m.input) ===
                      JSON.stringify(prepared.move.input),
                ) || nextCompanionMove(view)?.action === prepared.move.action;
        if (due)
          await performAction(
            c,
            room,
            members,
            profile,
            prepared.move.action,
            prepared.move.input,
          );
      } else if (prepared.bubbles?.length) {
        const [text, ...rest] = prepared.bubbles;
        await performAction(c, room, members, profile, "send", {
          id: bubbleId(job.id, job.payload.bubbleIndex ?? 0),
          type: "text",
          text,
          ...(["reaction", "story-chat"].includes(job.kind) && room.current_card
            ? { replyToCardId: room.current_card.id }
            : {}),
        });
        if (rest.length) {
          await c.query(
            "UPDATE afterhours.companion_actions SET status='prepared',payload=$2,due_at=$3,lease_until=NULL WHERE id=$1",
            [
              job.id,
              {
                ...job.payload,
                prepared: {
                  ...prepared,
                  bubbles: rest,
                  deliveryAt: clock() + 1200,
                },
              },
              new Date(clock() + 1200),
            ],
          );
          // Each bubble has a different idempotency id; no second model call.
          await c.query(
            "UPDATE afterhours.companion_actions SET payload=jsonb_set(payload,'{bubbleIndex}',to_jsonb(coalesce((payload->>'bubbleIndex')::int,0)+1)) WHERE id=$1",
            [job.id],
          );
          return;
        }
      }
      if (prepared.pause)
        await saveStatus(c, room, {
          status: "paused",
          error: prepared.pause.message,
          support: prepared.pause.support ?? SUPPORT,
        });
      if (prepared.limit)
        await saveStatus(c, room, {
          status: "limit",
          limit:
            "Your companion play allowance has been reached. Human games remain available.",
        });
      else if (prepared.recovered && room.extras?.companion?.status === "limit")
        await saveStatus(c, room, { status: "idle", limit: null });
      await c.query(
        "UPDATE afterhours.companion_actions SET status='done',payload='{}',finished_at=now(),lease_until=NULL WHERE id=$1",
        [job.id],
      );
      await queueRoomWork(c, room, await membersFor(c, room.id, profile.id));
    });
  }
  async function processRoomWork(
    pool,
    roomId,
    { actorId, maxMs = 11000 } = {},
  ) {
    if (!companionConfigured() || !actorId) return;
    const started = clock();
    let job;
    try {
      job = await claim(pool, roomId, actorId);
      if (!job) return;
      const context = await contextFor(pool, job);
      if (!context) {
        await transaction(pool, (c) =>
          c.query(
            "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE id=$1",
            [job.id],
          ),
        );
        return;
      }
      if (job.prepared) {
        await finish(pool, job, context, job.payload.prepared);
        return;
      }
      if (job.payload.move) {
        await finish(pool, job, context, {
          move: job.payload.move,
          deliveryAt: clock(),
        });
        return;
      }
      if (job.kind === "ready") {
        await finish(pool, job, context, {
          move: { action: "ready", input: { round: job.round_number } },
          deliveryAt: job.payload.deliveryAt ?? clock() + 1500,
        });
        return;
      }
      const { view, persona, memory } = context;
      const source = view.messages.find(
        (m) => m.id === job.payload.sourceMessageId,
      );
      if (source?.type === "voice") {
        await finish(pool, job, context, {
          bubbles: ["I can’t listen to voice notes yet. Type me the gist?"],
          deliveryAt: clock() + 800,
        });
        return;
      }
      const safety =
        job.payload.safety ??
        (job.kind === "chat"
          ? classifyPlayerSafety(source?.text ?? "")
          : { kind: "none" });
      if (safety.kind !== "none") {
        if (safety.review)
          await transaction(pool, async (c) => {
            await c.query(
              "UPDATE afterhours.profiles SET review_hold=true WHERE id=$1 AND NOT is_companion",
              [job.profile_id],
            );
            await c.query(
              "INSERT INTO afterhours.safety_reports(reporter_id,target_id,reason,note,evidence) VALUES(NULL,$1,'underage','A current first-person minor-age signal in an AI companion room requires review.','[]')",
              [job.profile_id],
            );
            await c.query(
              "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE profile_id=$1 AND id<>$2 AND status IN('pending','processing','prepared')",
              [job.profile_id, job.id],
            );
          });
        await finish(pool, job, context, {
          bubbles: [safety.message],
          deliveryAt: clock(),
          ...(safety.pause
            ? {
                pause: {
                  message: safety.message,
                  support: safety.support?.length ? safety.support : SUPPORT,
                },
              }
            : {}),
        });
        return;
      }
      if (context.room.extras?.companion?.status === "paused") {
        await finish(pool, job, context, null);
        return;
      }
      const purpose =
        job.kind === "answer"
          ? "game"
          : ["opener", "nudge", "story-chat"].includes(job.kind)
            ? "chat"
            : job.kind;
      const prompt = buildCompanionPrompt({
        view,
        persona,
        memories: memory.memories,
        playerModel: memory.playerModel,
        mood: context.room.extras?.companion?.mood ?? resetMood(),
        messages: view.messages,
        purpose,
      });
      if (job.kind === "nudge")
        prompt.messages.push({
          role: "user",
          content:
            "A quiet pause. Offer one gentle, optional check-in without pressure. This is the only nudge this night.",
        });
      if (job.kind === "story-chat")
        prompt.messages.push({
          role: "user",
          content:
            "A human chose Tell me more about your revealed card. Give a short, specific fictional story or why in your own voice. Do not repeat the answer verbatim or invent private facts about the player.",
        });
      if (job.kind === "opener")
        prompt.messages.push({
          role: "user",
          content: memory.memories.length
            ? "Open this new night with a light, natural callback to at most one supplied memory. Never invent a previous win, date or promise. Avoid reciting private facts. Keep your fictional AI identity clear."
            : "Open this new night with one short in-character greeting. Be clear that you are an AI game companion. No invented shared history.",
        });
      if (context.room.extras?.companion?.noFlirt)
        prompt.messages.push({
          role: "user",
          content:
            "A player has asked for no flirting. Respect this boundary across all responses. Keep the table friendly and non-romantic.",
        });
      let data,
        reservation,
        usage = {},
        limited = false;
      if (companionMocked()) {
        data =
          purpose === "memory"
            ? { memories: [] }
            : purpose === "game"
              ? null
              : {
                  text:
                    job.kind === "opener"
                      ? `${persona.name} here — your AI ${persona.key === "tobi" ? "game padi" : "game companion"}. Let’s make this a good round.`
                      : source?.type === "voice"
                        ? "I can’t listen to voice notes yet. Type me the gist?"
                        : "I’m going with my first instinct on this one. What made you choose yours?",
                };
      } else {
        try {
          const bound =
            Buffer.byteLength(
              JSON.stringify(prompt.system) +
                JSON.stringify(prompt.messages) +
                JSON.stringify(prompt.schema),
              "utf8",
            ) + 512;
          reservation = await transaction(pool, (c) =>
            reserveBudget(c, {
              profileId: job.profile_id,
              roomId,
              nightId: job.night_id,
              jobKey: job.job_key,
              model:
                purpose === "chat" || purpose === "reaction"
                  ? "claude-sonnet-5-5"
                  : "claude-haiku-5-5",
              purpose,
              inputTokenBound: bound,
              maxTokens: prompt.maxTokens,
            }),
          );
          if (!reservation.reused && clock() - started < maxMs - 1200) {
            const result = await generate({
              ...prompt,
              model: reservation.model,
              timeoutMs: Math.max(
                1000,
                Math.min(6000, maxMs - (clock() - started) - 800),
              ),
            });
            data = result.data;
            usage = result.usage;
            await transaction(pool, (c) => settleBudget(c, reservation, usage));
          } else if (!reservation.reused) {
            // This request never reached the provider; release its known-unused
            // reservation instead of leaving a false accounting hold.
            await transaction(pool, (c) => settleBudget(c, reservation, {}));
          }
        } catch (e) {
          limited = e.code === "companion_limit";
          if (reservation && !reservation.reused)
            await transaction(pool, (c) =>
              settleBudget(c, reservation, e.usage ?? {}, {
                uncertain: !e.usage,
              }),
            ).catch(() => {});
        }
      }
      if (purpose === "game") {
        const move = data
          ? (normalizeCompanionMove(view, data, persona) ??
            fallbackCompanionMove(view, persona))
          : fallbackCompanionMove(view, persona);
        if (limited && move?.input?.answer)
          move.input.answer = { type: "pass" };
        const wait =
          ["compose"].includes(move?.action) || view.game === "whosaid"
            ? 10000 + random() * 5000
            : 2000 + random() * 2500;
        await finish(
          pool,
          job,
          context,
          move
            ? {
                move,
                deliveryAt: clock() + wait,
                limit: limited,
                recovered: !!data,
              }
            : null,
        );
      } else if (purpose === "memory")
        await finish(pool, job, context, { memories: data?.memories ?? [] });
      else {
        const text = limited
          ? "That’s my play allowance for now. You can still play with friends, or we can pick this up another time."
          : (data?.text ??
            "Lost my train of thought for a second. Let’s keep this one simple.");
        const checked = inspectOutput(polishReply(text), { heat: view.heat });
        const bubbles = splitBubbles(
          checked.ok ? checked.text : "I’ll keep that one private. Your turn.",
        );
        await finish(pool, job, context, {
          bubbles,
          deliveryAt:
            clock() + Math.min(4000, typingDelay(bubbles[0] ?? "", { random })),
          limit: limited,
          recovered: !!data,
        });
      }
    } catch {
      // No prompt, personal content, SDK error body or key enters production logs.
      if (job)
        await transaction(pool, async (c) => {
          const room = (
            await c.query(
              "SELECT * FROM afterhours.online_rooms WHERE id=$1 FOR UPDATE",
              [job.room_id],
            )
          ).rows[0];
          const result = await c.query(
            "UPDATE afterhours.companion_actions SET status=CASE WHEN attempts<3 THEN 'pending' ELSE 'failed' END,payload=CASE WHEN attempts<3 THEN payload ELSE '{}'::jsonb END,due_at=now()+interval '1 second',lease_until=NULL WHERE id=$1 AND lease_token=$2 AND status='processing' RETURNING status",
            [job.id, job.lease_token],
          );
          if (room && result.rows[0]?.status === "pending")
            await saveStatus(c, room, {
              status: "retrying",
              retryAt: clock() + 1000,
            });
        }).catch(() => {});
    }
  }
  async function beforeJoinRoom(c, room, joining) {
    const state = room.extras?.companion;
    if (!state?.warmup || state.keepOnJoin || joining.is_companion) return;
    const member = (await membersFor(c, room.id)).find(ai);
    if (!member) return;
    const persona = getPersona(member.companionKey);
    const profile = (
      await c.query("SELECT * FROM afterhours.profiles WHERE id=$1", [
        member.id,
      ])
    ).rows[0];
    await performAction(
      c,
      room,
      await membersFor(c, room.id),
      profile,
      "send",
      {
        id: randomUUID(),
        type: "text",
        text: `${persona?.name ?? "Your AI companion"} signing off — enjoy your game together.`,
      },
    );
    await c.query(
      "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE room_id=$1 AND status IN('pending','processing','prepared')",
      [room.id],
    );
    await c.query(
      "UPDATE afterhours.online_members SET active=false,typing_at=NULL WHERE room_id=$1 AND profile_id=$2",
      [room.id, member.id],
    );
    await c.query("DELETE FROM afterhours.online_answers WHERE room_id=$1", [
      room.id,
    ]);
    const updated = (
      await c.query(
        "UPDATE afterhours.online_rooms SET status='waiting',round_number=0,turn_index=0,current_game=NULL,current_card=NULL,round_secret=NULL,used_cards='{}',night_id=gen_random_uuid(),extras=$2,revision=revision+1 WHERE id=$1 RETURNING *",
        [
          room.id,
          {
            preset: "custom",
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
      )
    ).rows[0];
    Object.assign(room, updated);
  }
  async function removeCompanion(c, room, host) {
    const members = await membersFor(c, room.id, host.id),
      member = members.find(ai);
    if (!member || room.host_profile_id !== host.id) return;
    const profile = (
      await c.query(
        "SELECT * FROM afterhours.profiles WHERE id=$1 AND is_companion",
        [member.id],
      )
    ).rows[0];
    await performAction(c, room, members, profile, "send", {
      id: randomUUID(),
      type: "text",
      text: `${getPersona(member.companionKey)?.name ?? "Your AI companion"} signing off. Enjoy the table together.`,
    });
    await c.query(
      "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}',lease_token=NULL WHERE room_id=$1 AND status IN('pending','processing','prepared')",
      [room.id],
    );
    await c.query(
      "UPDATE afterhours.online_members SET active=false,typing_at=NULL WHERE room_id=$1 AND profile_id=$2",
      [room.id, member.id],
    );
    delete room.extras.companion;
    if (room.status === "playing") {
      const remaining = await membersFor(c, room.id, host.id);
      if (!sizeProblem(room.mode, remaining.length)) {
        // The current card may refer to the departing character. Deal the next
        // validated card, retaining completed rounds, history and conversation.
        await c.query(
          "DELETE FROM afterhours.online_answers WHERE room_id=$1 AND round_number=$2 AND profile_id=$3",
          [room.id, room.round_number, member.id],
        );
        await performAction(c, room, remaining, host, "skip", {
          round: room.round_number,
        });
      } else {
        await c.query(
          "DELETE FROM afterhours.online_answers WHERE room_id=$1",
          [room.id],
        );
        const updated = (
          await c.query(
            "UPDATE afterhours.online_rooms SET status='waiting',round_number=0,turn_index=0,current_game=NULL,current_card=NULL,round_secret=NULL,used_cards='{}',night_id=gen_random_uuid(),extras=$2,revision=revision+1 WHERE id=$1 RETURNING *",
            [
              room.id,
              {
                preset: "custom",
                notice:
                  "The AI player left. Invite someone or choose a game for this table size.",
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
          )
        ).rows[0];
        Object.assign(room, updated);
      }
    }
  }
  async function queueDailyWork(c, card, me) {
    if (!companionConfigured()) return;
    const peer = (
      await c.query(
        "SELECT * FROM afterhours.profiles WHERE id=$1 AND is_companion",
        [card.first_id === me.id ? card.second_id : card.first_id],
      )
    ).rows[0];
    if (!peer) return;
    const rel = (
      await c.query(
        "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key=$2",
        [me.id, peer.companion_key],
      )
    ).rows[0];
    if (!rel || rel.blocked_at) return;
    const answered = (
      await c.query(
        "SELECT 1 FROM afterhours.daily_answers WHERE card_id=$1 AND profile_id=$2",
        [card.id, peer.id],
      )
    ).rows.length;
    const latest = (
      await c.query(
        "SELECT id,body FROM afterhours.daily_messages WHERE card_id=$1 AND author_id=$2 ORDER BY created_at DESC,id DESC LIMIT 1",
        [card.id, me.id],
      )
    ).rows[0];
    const safety = classifyPlayerSafety(latest?.body ?? "");
    const safetyPause = Boolean(safety.pause || safety.review);
    const kind = safetyPause
      ? "daily-chat"
      : answered
        ? latest
          ? "daily-chat"
          : null
        : "daily-answer";
    if (!kind) return;
    const jobKey = digest(
      `${card.id}:${kind}:${latest?.id ?? ""}:${rel.memory_generation}`,
    );
    if (safetyPause) {
      // The ordinary daily action already owns the pair's daily advisory lock.
      // Keep only a content-free pause bit beyond the safety reply itself.
      await c.query(
        `INSERT INTO afterhours.companion_actions(companion_id,profile_id,night_id,kind,job_key,payload,status) VALUES($1,$2,$3,$4,$5,$6,'done') ON CONFLICT DO NOTHING`,
        [
          peer.id,
          me.id,
          card.id,
          "daily-pause",
          digest(`${card.id}:daily-pause`),
          { pause: true },
        ],
      );
      await c.query(
        "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}',lease_token=NULL WHERE room_id IS NULL AND night_id=$1 AND profile_id=$2 AND job_key<>$3 AND status IN('pending','processing','prepared')",
        [card.id, me.id, jobKey],
      );
    } else if (
      (
        await c.query(
          "SELECT 1 FROM afterhours.companion_actions WHERE room_id IS NULL AND night_id=$1 AND profile_id=$2 AND kind='daily-pause' AND status='done'",
          [card.id, me.id],
        )
      ).rows.length
    )
      return;
    await c.query(
      `INSERT INTO afterhours.companion_actions(companion_id,profile_id,night_id,kind,job_key,payload) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,
      [
        peer.id,
        me.id,
        card.id,
        kind,
        jobKey,
        {
          personaKey: peer.companion_key,
          generation: rel.memory_generation,
          sourceMessageId: latest?.id,
          ...(safetyPause ? { safety } : {}),
        },
      ],
    );
  }
  async function processDailyWork(pool, cardId, { actorId } = {}) {
    if (!companionConfigured() || !actorId) return;
    const job = await transaction(pool, async (c) => {
      await c.query(
        "UPDATE afterhours.companion_actions SET status='pending',lease_until=NULL WHERE room_id IS NULL AND night_id=$1 AND profile_id=$2 AND status='processing' AND lease_until<now() AND attempts<3",
        [cardId, actorId],
      );
      const row = (
        await c.query(
          `SELECT * FROM afterhours.companion_actions WHERE room_id IS NULL AND night_id=$1 AND profile_id=$2 AND status='pending' AND kind IN('daily-answer','daily-chat') ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1`,
          [cardId, actorId],
        )
      ).rows[0];
      if (!row) return null;
      row.lease_token = randomUUID();
      await c.query(
        "UPDATE afterhours.companion_actions SET status='processing',attempts=attempts+1,lease_token=$2,lease_until=now()+interval '45 seconds' WHERE id=$1",
        [row.id, row.lease_token],
      );
      return row;
    });
    if (!job) return;
    const load = async (c) => {
      // Completion takes this lock before relationship/job locks as well; a
      // concurrent crisis queue can cancel work without an inverse lock order.
      await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
        `afterhours-daily:${[actorId, job.companion_id].sort().join(":")}`,
      ]);
      const paused =
        (
          await c.query(
            "SELECT 1 FROM afterhours.companion_actions WHERE room_id IS NULL AND night_id=$1 AND profile_id=$2 AND kind='daily-pause' AND status='done'",
            [cardId, actorId],
          )
        ).rows.length > 0;
      if (paused && !job.payload.safety?.pause && !job.payload.safety?.review)
        return null;
      const card = (
        await c.query(
          "SELECT * FROM afterhours.daily_cards WHERE id=$1 AND expires_at>now() AND $2::uuid IN(first_id,second_id)",
          [cardId, actorId],
        )
      ).rows[0];
      const rel = (
        await c.query(
          "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key=$2",
          [actorId, job.payload.personaKey],
        )
      ).rows[0];
      if (
        !card ||
        !rel ||
        rel.blocked_at ||
        rel.memory_generation !== job.payload.generation
      )
        return null;
      const me = (
        await c.query(
          "SELECT * FROM afterhours.profiles WHERE id=$1 AND is_companion",
          [job.companion_id],
        )
      ).rows[0];
      const projected = await daily(
        { action: "poll", id: cardId, playerId: actorId },
        c,
        me,
      );
      const memory = await retrieveMemories(
        c,
        actorId,
        job.payload.personaKey,
        { text: card.prompt.text },
      );
      const human = (
        await c.query(
          "SELECT display_name FROM afterhours.profiles WHERE id=$1",
          [actorId],
        )
      ).rows[0];
      return {
        me,
        memory,
        view: {
          you: me.id,
          game: "together",
          phase: "answer",
          round: 1,
          heat: "chill",
          players: [me.id, actorId],
          members: [
            { id: me.id, name: me.display_name, isCompanion: true },
            { id: actorId, name: human?.display_name },
          ],
          prompt: card.prompt,
          yourAnswer: projected.card.yourAnswer,
          choicesComplete: projected.card.revealed,
          choices: projected.card.choices.map((v) => ({
            id: v.you ? me.id : actorId,
            answer: v.answer,
          })),
          messages: projected.card.messages.map((v) => ({
            id: v.id,
            type: "text",
            text: v.text,
            authorId: v.you ? me.id : actorId,
            author: v.you ? me.display_name : human?.display_name,
          })),
        },
      };
    };
    try {
      const context = await transaction(pool, load);
      if (!context) throw Error("stale");
      const persona = getPersona(job.payload.personaKey),
        purpose = job.kind === "daily-answer" ? "game" : "chat";
      const source = context.view.messages.find(
        (m) => m.id === job.payload.sourceMessageId,
      );
      const safety =
        job.payload.safety ?? classifyPlayerSafety(source?.text ?? "");
      let data, reservation;
      if (safety.kind !== "none") data = { text: safety.message };
      else if (!companionMocked()) {
        const prompt = buildCompanionPrompt({
          view: context.view,
          persona,
          memories: context.memory.memories,
          playerModel: context.memory.playerModel,
          messages: context.view.messages,
          purpose,
        });
        try {
          reservation = await transaction(pool, (c) =>
            reserveBudget(c, {
              profileId: actorId,
              roomId: null,
              nightId: cardId,
              jobKey: job.job_key,
              model:
                purpose === "game" ? "claude-haiku-5-5" : "claude-sonnet-5-5",
              purpose: "daily",
              inputTokenBound: Buffer.byteLength(JSON.stringify(prompt)) + 512,
              maxTokens: prompt.maxTokens,
            }),
          );
          if (!reservation.reused) {
            const response = await generate({
              ...prompt,
              model: reservation.model,
              timeoutMs: 6000,
            });
            data = response.data;
            await transaction(pool, (c) =>
              settleBudget(c, reservation, response.usage),
            );
          }
        } catch (e) {
          if (reservation && !reservation.reused)
            await transaction(pool, (c) =>
              settleBudget(c, reservation, e.usage ?? {}, {
                uncertain: !e.usage,
              }),
            );
        }
      }
      await transaction(pool, async (c) => {
        await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          "afterhours-pair:" + [actorId, job.companion_id].sort().join(":"),
        ]);
        await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
          `afterhours-daily:${[actorId, job.companion_id].sort().join(":")}`,
        ]);
        // Lock relationship with the completion so an off/delete/block cannot race it.
        await c.query(
          "SELECT 1 FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key=$2 FOR UPDATE",
          [actorId, job.payload.personaKey],
        );
        const live = (
          await c.query(
            "SELECT id FROM afterhours.companion_actions WHERE id=$1 AND lease_token=$2 AND status='processing' FOR UPDATE",
            [job.id, job.lease_token],
          )
        ).rows[0];
        if (!live) return;
        const current = await load(c);
        if (!current) throw Error("stale");
        if (purpose === "game") {
          const move =
            (data
              ? normalizeCompanionMove(current.view, data, persona)
              : null) ?? fallbackCompanionMove(current.view, persona);
          await daily(
            {
              action: "answer",
              id: cardId,
              playerId: actorId,
              answer: move?.input?.answer ?? { type: "pass" },
            },
            c,
            current.me,
          );
        } else {
          const checked = inspectOutput(
            data?.text ?? "I am here for a quick game. Want to open a table?",
            { heat: "chill" },
          );
          await daily(
            {
              action: "message",
              id: cardId,
              playerId: actorId,
              clientId: bubbleId(job.id),
              text: checked.ok ? checked.text : "Let’s keep this one light.",
            },
            c,
            current.me,
          );
        }
        if (safety.review) {
          await c.query(
            "UPDATE afterhours.profiles SET review_hold=true WHERE id=$1 AND NOT is_companion",
            [actorId],
          );
          await c.query(
            "INSERT INTO afterhours.safety_reports(reporter_id,target_id,reason,note,evidence) VALUES(NULL,$1,'underage','Current first-person minor-age signal in companion daily chat.','[]')",
            [actorId],
          );
        }
        await c.query(
          "UPDATE afterhours.companion_actions SET status='done',payload='{}',finished_at=now() WHERE id=$1",
          [job.id],
        );
      });
    } catch {
      await transaction(pool, (c) =>
        c.query(
          "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE id=$1 AND lease_token=$2",
          [job.id, job.lease_token],
        ),
      ).catch(() => {});
    }
  }
  return {
    queueRoomWork,
    processRoomWork,
    beforeJoinRoom,
    removeCompanion,
    queueDailyWork,
    processDailyWork,
  };
}
