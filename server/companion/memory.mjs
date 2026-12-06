import { onlineError as fail } from "../account-auth.mjs";
export const memoryCanCommit = (relationship, generation) =>
  Boolean(
    relationship?.memory_enabled &&
    !relationship.blocked_at &&
    relationship.memory_generation === generation,
  );
const kinds = [
  "fact",
  "preference",
  "story",
  "boundary",
  "inside_joke",
  "game_pattern",
  "emotional_note",
];
export function sanitizeMemory(value) {
  const content =
    typeof value?.content === "string"
      ? value.content.replace(/\s+/g, " ").trim()
      : "";
  if (
    !kinds.includes(value?.kind) ||
    !content ||
    content.length > 500 ||
    /(?:[\w.+-]+@[\w.-]+\.[a-z]{2,}|\+?\d[\d ()-]{8,}\d|\b(?:password|api.?key|access.?token|suicid\w*|self[ -]?harm\w*|kill myself|wants? to die|sexual abuse|credit card)\b)/i.test(
      content,
    )
  )
    return null;
  return {
    kind: value.kind,
    content,
    importance:
      value.kind === "boundary"
        ? 5
        : Math.max(1, Math.min(5, Math.trunc(Number(value.importance) || 1))),
  };
}
export async function ensureRelationship(c, profileId, key, options = {}) {
  await c.query(
    `INSERT INTO afterhours.companion_relationships(profile_id,companion_key,memory_enabled) SELECT id,$2,$3 FROM afterhours.profiles WHERE id=$1 AND NOT is_companion AND adult_confirmed_at IS NOT NULL AND disabled_at IS NULL AND NOT review_hold ON CONFLICT DO NOTHING`,
    [profileId, key, options.memoryEnabled === true],
  );
  const row = (
    await c.query(
      "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key=$2",
      [profileId, key],
    )
  ).rows[0];
  if (!row)
    throw fail("This companion is not available for this account.", 403);
  return row;
}
export async function memoryView(c, profileId, key) {
  const rel = await ensureRelationship(c, profileId, key);
  const memories = (
    await c.query(
      'SELECT id,kind,content,importance,created_at AS "createdAt",companion_key AS "sourceCompanionKey" FROM afterhours.companion_memories WHERE profile_id=$1 AND companion_key=$2 AND deleted_at IS NULL ORDER BY (kind=\'boundary\') DESC,importance DESC,created_at DESC LIMIT 200',
      [profileId, key],
    )
  ).rows;
  if (rel.memory_enabled && rel.share_memories && !rel.blocked_at)
    memories.push(
      ...(
        await c.query(
          `SELECT m.id,m.kind,m.content,m.importance,m.created_at AS "createdAt",m.companion_key AS "sourceCompanionKey" FROM afterhours.companion_memories m JOIN afterhours.companion_relationships r ON r.profile_id=m.profile_id AND r.companion_key=m.companion_key WHERE m.profile_id=$1 AND m.companion_key<>$2 AND $3 AND r.memory_enabled AND r.share_memories AND r.blocked_at IS NULL AND m.generation=r.memory_generation AND m.deleted_at IS NULL ORDER BY (m.kind='boundary') DESC,m.importance DESC,m.created_at DESC LIMIT 800`,
          [profileId, key, rel.share_memories],
        )
      ).rows,
    );
  const patterns =
    (
      await c.query(
        "SELECT patterns FROM afterhours.companion_player_model WHERE profile_id=$1 AND companion_key=$2 AND generation=$3",
        [profileId, key, rel.memory_generation],
      )
    ).rows[0]?.patterns ?? {};
  return {
    companionKey: key,
    memoryEnabled: rel.memory_enabled,
    shareAcrossCompanions: rel.share_memories,
    generation: rel.memory_generation,
    memories,
    patterns,
  };
}
export async function forgetMemories(
  c,
  profileId,
  key,
  memoryId = null,
  { disable = false } = {},
) {
  // Lock every source relationship for this owner in a fixed order before
  // resolving sharing consent. A source toggle cannot race a shared deletion.
  await c.query(
    "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 ORDER BY companion_key FOR UPDATE",
    [profileId],
  );
  const target = await ensureRelationship(c, profileId, key);
  let sourceKey = key;
  if (memoryId !== null) {
    const selected = (
      await c.query(
        `SELECT m.id,m.companion_key AS "sourceCompanionKey" FROM afterhours.companion_memories m JOIN afterhours.companion_relationships r ON r.profile_id=m.profile_id AND r.companion_key=m.companion_key WHERE m.profile_id=$1 AND m.id=$3 AND m.deleted_at IS NULL AND (m.companion_key=$2 OR ($4 AND r.memory_enabled AND r.share_memories AND r.blocked_at IS NULL AND m.generation=r.memory_generation))`,
        [
          profileId,
          key,
          memoryId,
          Boolean(
            target.memory_enabled &&
            target.share_memories &&
            !target.blocked_at,
          ),
        ],
      )
    ).rows[0];
    if (!selected) throw fail("This saved memory is unavailable.", 404);
    sourceKey = selected.sourceCompanionKey;
  }
  const rel = (
    await c.query(
      `UPDATE afterhours.companion_relationships SET memory_generation=memory_generation+1,memory_since=now(),memory_enabled=CASE WHEN $3 THEN false ELSE memory_enabled END,share_memories=CASE WHEN $4 THEN false ELSE share_memories END WHERE profile_id=$1 AND companion_key=$2 RETURNING *`,
      [profileId, sourceKey, disable, memoryId === null],
    )
  ).rows[0];
  await c.query(
    `DELETE FROM afterhours.companion_memories WHERE profile_id=$1 AND companion_key=$2 AND ($3::uuid IS NULL OR id=$3)`,
    [profileId, sourceKey, memoryId],
  );
  await c.query(
    "UPDATE afterhours.companion_memories SET generation=$3 WHERE profile_id=$1 AND companion_key=$2",
    [profileId, sourceKey, rel.memory_generation],
  );
  await c.query(
    "DELETE FROM afterhours.companion_player_model WHERE profile_id=$1 AND companion_key=$2",
    [profileId, sourceKey],
  );
  if (sourceKey !== key) {
    const changed = (
      await c.query(
        "UPDATE afterhours.companion_relationships SET memory_generation=memory_generation+1,memory_since=now() WHERE profile_id=$1 AND companion_key=$2 RETURNING *",
        [profileId, key],
      )
    ).rows[0];
    await c.query(
      "UPDATE afterhours.companion_memories SET generation=$3 WHERE profile_id=$1 AND companion_key=$2",
      [profileId, key, changed.memory_generation],
    );
    await c.query(
      "DELETE FROM afterhours.companion_player_model WHERE profile_id=$1 AND companion_key=$2",
      [profileId, key],
    );
  }
  await c.query(
    "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE profile_id=$1 AND status IN('pending','processing','prepared')",
    [profileId],
  );
  return memoryView(c, profileId, key);
}
export async function setMemorySettings(c, profileId, key, input) {
  if (
    typeof input.memoryEnabled !== "boolean" ||
    (input.shareAcrossCompanions !== undefined &&
      typeof input.shareAcrossCompanions !== "boolean")
  )
    throw fail("Choose your memory preferences.");
  const rel = await ensureRelationship(c, profileId, key);
  const memoryChanged = input.memoryEnabled !== rel.memory_enabled;
  const sharingChanged =
    input.shareAcrossCompanions !== undefined &&
    input.shareAcrossCompanions !== rel.share_memories;
  if (memoryChanged || sharingChanged) {
    const changed = (
      await c.query(
        "UPDATE afterhours.companion_relationships SET memory_enabled=$3,share_memories=$4,memory_generation=memory_generation+1,memory_since=CASE WHEN $5 THEN now() ELSE memory_since END WHERE profile_id=$1 AND companion_key=$2 RETURNING memory_generation",
        [
          profileId,
          key,
          input.memoryEnabled,
          input.shareAcrossCompanions ?? rel.share_memories,
          memoryChanged,
        ],
      )
    ).rows[0];
    // OFF stops use and extraction but keeps facts visible. Only Delete/Forget
    // removes them; re-enabling explicitly restores retained facts at a fresh
    // generation, never an in-flight completion from before the change.
    await c.query(
      "UPDATE afterhours.companion_memories SET generation=$3 WHERE profile_id=$1 AND companion_key=$2",
      [profileId, key, changed.memory_generation],
    );
    await c.query(
      "DELETE FROM afterhours.companion_player_model WHERE profile_id=$1 AND companion_key=$2",
      [profileId, key],
    );
    await c.query(
      "UPDATE afterhours.companion_actions SET status='cancelled',payload='{}' WHERE profile_id=$1 AND status IN('pending','processing','prepared')",
      [profileId],
    );
  }
  return memoryView(c, profileId, key);
}
export async function retrieveMemories(
  c,
  profileId,
  key,
  { group = false, text = "" } = {},
) {
  const rel = await ensureRelationship(c, profileId, key);
  if (group || !rel.memory_enabled || rel.blocked_at)
    return {
      generation: rel.memory_generation,
      memories: [],
      playerModel: {},
      since: rel.memory_since,
    };
  const rows = (
    await c.query(
      `SELECT m.id,m.kind,m.content,m.importance,m.created_at,m.companion_key AS "sourceCompanionKey" FROM afterhours.companion_memories m JOIN afterhours.companion_relationships r ON r.profile_id=m.profile_id AND r.companion_key=m.companion_key WHERE m.profile_id=$1 AND r.memory_enabled AND r.blocked_at IS NULL AND m.generation=r.memory_generation AND m.deleted_at IS NULL AND (m.companion_key=$2 OR ($3 AND r.share_memories)) ORDER BY (m.kind='boundary') DESC,(m.companion_key=$2) DESC,m.importance DESC,m.created_at DESC LIMIT 1000`,
      [profileId, key, rel.share_memories],
    )
  ).rows;
  const terms =
    String(text)
      .toLocaleLowerCase()
      .match(/[\p{L}]{4,}/gu) ?? [];
  const score = (m) =>
    m.importance * 10 +
    terms.filter((t) => m.content.toLocaleLowerCase().includes(t)).length * 3 -
    Math.min(20, (Date.now() - new Date(m.created_at).getTime()) / 86400000);
  const boundaries = rows
    .filter((m) => m.kind === "boundary")
    .sort(
      (a, b) =>
        Number(b.sourceCompanionKey === key) -
        Number(a.sourceCompanionKey === key),
    )
    .slice(0, 200);
  const facts = rows
    .filter((m) => m.kind !== "boundary")
    .sort((a, b) => score(b) - score(a))
    .slice(0, 8);
  const memories = [...boundaries, ...facts].map(
    ({ id, kind, content, sourceCompanionKey }) => ({
      id,
      kind,
      content,
      sourceCompanionKey,
    }),
  );
  if (memories.length)
    await c.query(
      "UPDATE afterhours.companion_memories SET last_used_at=now() WHERE id=ANY($1::uuid[]) AND profile_id=$2",
      [memories.map((m) => m.id), profileId],
    );
  const model =
    (
      await c.query(
        "SELECT patterns FROM afterhours.companion_player_model WHERE profile_id=$1 AND companion_key=$2 AND generation=$3",
        [profileId, key, rel.memory_generation],
      )
    ).rows[0]?.patterns ?? {};
  return {
    generation: rel.memory_generation,
    memories,
    playerModel: model,
    since: rel.memory_since,
  };
}
export async function saveExtractedMemories(
  c,
  profileId,
  key,
  generation,
  values,
  { roomId = null, round = null } = {},
) {
  const rel = (
    await c.query(
      "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key=$2 FOR UPDATE",
      [profileId, key],
    )
  ).rows[0];
  if (!memoryCanCommit(rel, generation)) return 0;
  let inserted = 0;
  for (const value of (Array.isArray(values) ? values : []).slice(0, 8)) {
    const safe = sanitizeMemory(value);
    if (!safe) continue;
    const r = await c.query(
      "INSERT INTO afterhours.companion_memories(profile_id,companion_key,kind,content,importance,source_room,source_round,generation) SELECT $1,$2,$3,$4,$5,$6,$7,$8 WHERE (SELECT count(*) FROM afterhours.companion_memories WHERE profile_id=$1 AND companion_key=$2)<200 ON CONFLICT(profile_id,companion_key,content) DO NOTHING",
      [
        profileId,
        key,
        safe.kind,
        safe.content,
        safe.importance,
        roomId,
        round,
        generation,
      ],
    );
    inserted += r.rowCount;
  }
  return inserted;
}
export async function refreshPlayerModel(c, profileId, key, generation) {
  const rel = (
    await c.query(
      "SELECT * FROM afterhours.companion_relationships WHERE profile_id=$1 AND companion_key=$2 FOR UPDATE",
      [profileId, key],
    )
  ).rows[0];
  if (!memoryCanCommit(rel, generation)) return null;
  const games = (
    await c.query(
      `SELECT a.game_kind AS game,count(*)::int rounds,count(*) FILTER(WHERE a.answer->>'type'='pass')::int passes FROM afterhours.online_answers a JOIN afterhours.online_rooms r ON r.id=a.room_id WHERE a.profile_id=$1 AND a.created_at>=$3 AND a.game_kind IS NOT NULL AND EXISTS(SELECT 1 FROM afterhours.online_members m JOIN afterhours.profiles p ON p.id=m.profile_id WHERE m.room_id=r.id AND p.companion_key=$2) GROUP BY a.game_kind`,
      [profileId, key, rel.memory_since],
    )
  ).rows;
  const messages = (
    await c.query(
      `SELECT count(*)::int messages,coalesce(round(avg(length(metadata->>'text'))),0)::int typical_length FROM afterhours.online_messages m WHERE m.author_id=$1 AND m.created_at>=$3 AND EXISTS(SELECT 1 FROM afterhours.online_members seat JOIN afterhours.profiles p ON p.id=seat.profile_id WHERE seat.room_id=m.room_id AND p.companion_key=$2) AND m.metadata->>'type'='text'`,
      [profileId, key, rel.memory_since],
    )
  ).rows[0];
  const patterns = {
    games,
    messages: messages?.messages ?? 0,
    typicalMessageLength: messages?.typical_length ?? 0,
  };
  const own = (
    await c.query(
      `SELECT a.game_kind AS game,a.answer,r.intensity AS mood,extract(hour FROM a.created_at AT TIME ZONE 'UTC')::int AS hour FROM afterhours.online_answers a JOIN afterhours.online_rooms r ON r.id=a.room_id WHERE a.profile_id=$1 AND a.created_at>=$3 AND EXISTS(SELECT 1 FROM afterhours.online_members m JOIN afterhours.profiles p ON p.id=m.profile_id WHERE m.room_id=r.id AND p.companion_key=$2) ORDER BY a.created_at DESC LIMIT 1000`,
      [profileId, key, rel.memory_since],
    )
  ).rows;
  const texts = (
    await c.query(
      `SELECT left(metadata->>'text',800) AS text FROM afterhours.online_messages m WHERE author_id=$1 AND created_at>=$3 AND metadata->>'type'='text' AND EXISTS(SELECT 1 FROM afterhours.online_members seat JOIN afterhours.profiles p ON p.id=seat.profile_id WHERE seat.room_id=m.room_id AND p.companion_key=$2) ORDER BY created_at DESC LIMIT 200`,
      [profileId, key, rel.memory_since],
    )
  ).rows.map((m) => m.text ?? "");
  const count = (values) =>
    Object.fromEntries(
      [...new Set(values)].map((v) => [
        v,
        values.filter((s) => s === v).length,
      ]),
    );
  patterns.preferredMoods = count(own.map((a) => a.mood));
  patterns.hotTakesChoices = count(
    own
      .filter((a) => a.game === "takes" && a.answer.type === "choice")
      .map((a) => String(a.answer.value)),
  );
  patterns.passRate = own.length
    ? own.filter((a) => a.answer.type === "pass").length / own.length
    : 0;
  patterns.boldOrAfterdarkShare = own.length
    ? own.filter((a) => a.mood !== "chill").length / own.length
    : 0;
  patterns.activeHoursUTC = count(own.map((a) => String(a.hour)));
  patterns.meldWords = [
    ...new Set(
      own
        .filter(
          (a) =>
            a.game === "meld" &&
            a.answer.type === "done" &&
            sanitizeMemory({ kind: "game_pattern", content: a.answer.text }),
        )
        .map((a) => a.answer.text),
    ),
  ].slice(0, 20);
  patterns.emojiMessageRate = texts.length
    ? texts.filter((s) => /\p{Extended_Pictographic}/u.test(s)).length /
      texts.length
    : 0;
  patterns.languageHints = {
    nigerianPidginMessages: texts.filter((s) =>
      /\b(?:abeg|wahala|dey|omo|na so|ehen|no vex)\b/i.test(s),
    ).length,
  };
  await c.query(
    "INSERT INTO afterhours.companion_player_model(profile_id,companion_key,patterns,generation) VALUES($1,$2,$3,$4) ON CONFLICT(profile_id,companion_key) DO UPDATE SET patterns=$3,generation=$4,updated_at=now()",
    [profileId, key, patterns, generation],
  );
  return patterns;
}
