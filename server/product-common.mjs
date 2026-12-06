import { onlineError as fail } from "./account-auth.mjs";
export const uuid = (value) =>
  typeof value === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
export const COMPANION_KEYS = ["mara", "ellis", "tobi", "jules", "noa"];
export const isCompanionProfile = (p) =>
  p?.is_companion === true &&
  p.auth_user_id === null &&
  COMPANION_KEYS.includes(p.companion_key);
export const pair = (ids) => [...new Set(ids)].sort();
export const heatRank = { chill: 0, bold: 1, afterdark: 2 };
export function requireProfile(p) {
  if (!p?.adult_confirmed_at || p.disabled_at || p.review_hold)
    throw fail("This profile is not available to play.", 403);
  return p;
}
export async function mutual(c, a, b) {
  const ids = pair([a, b]);
  if (ids.length !== 2) return null;
  return (
    (
      await c.query(
        "SELECT * FROM afterhours.regulars WHERE first_id=$1 AND second_id=$2",
        ids,
      )
    ).rows[0] ?? null
  );
}
export async function pairAllowed(c, a, b) {
  const ids = pair([a, b]);
  if (ids.length !== 2) throw fail("Choose another player.");
  const rows = (
    await c.query(
      `SELECT p.* FROM afterhours.profiles p LEFT JOIN neon_auth."user" u ON u.id::text=p.auth_user_id WHERE p.id=ANY($1::uuid[]) AND p.adult_confirmed_at IS NOT NULL AND p.disabled_at IS NULL AND NOT p.review_hold AND ((NOT coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND u."emailVerified" AND (NOT coalesce(u.banned,false) OR u."banExpires"<now())) OR (coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND p.auth_user_id IS NULL AND to_jsonb(p)->>'companion_key' IN('mara','ellis','tobi','jules','noa'))) AND NOT EXISTS(SELECT 1 FROM afterhours.player_blocks WHERE (blocker_id=$2 AND blocked_id=$3) OR (blocker_id=$3 AND blocked_id=$2)) ORDER BY p.id`,
      [ids, a, b],
    )
  ).rows;
  if (rows.length !== 2) throw fail("This player is not available.", 404);
  return rows;
}
/** Everyone in a group is verified, available, and has no block with anyone else. */
export async function groupAllowed(c, ids) {
  const unique = pair(ids);
  if (unique.length < 2) throw fail("Choose another player.");
  const rows = (
    await c.query(
      `SELECT p.* FROM afterhours.profiles p LEFT JOIN neon_auth."user" u ON u.id::text=p.auth_user_id WHERE p.id=ANY($1::uuid[]) AND p.adult_confirmed_at IS NOT NULL AND p.disabled_at IS NULL AND NOT p.review_hold AND ((NOT coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND u."emailVerified" AND (NOT coalesce(u.banned,false) OR u."banExpires"<now())) OR (coalesce((to_jsonb(p)->>'is_companion')::boolean,false) AND p.auth_user_id IS NULL AND to_jsonb(p)->>'companion_key' IN('mara','ellis','tobi','jules','noa'))) AND NOT EXISTS(SELECT 1 FROM afterhours.player_blocks WHERE blocker_id=ANY($1::uuid[]) AND blocked_id=ANY($1::uuid[])) ORDER BY p.id`,
      [unique],
    )
  ).rows;
  if (rows.length !== unique.length)
    throw fail("This player is not available.", 404);
  return rows;
}
export function publicPerson(row, { known = false } = {}) {
  return {
    id: row.id,
    ...(isCompanionProfile(row)
      ? { isCompanion: true, companionKey: row.companion_key }
      : {}),
    name: row.display_name,
    bio: row.bio,
    avatar: row.avatar,
    color: row.color,
    photo:
      row.preferences?.photoVisibility === "played" && !known
        ? null
        : (row.photo ?? null),
    preferences: {
      games: row.preferences?.games ?? [],
      languages: row.preferences?.languages ?? [],
      ceiling: row.preferences?.ceiling ?? "bold",
    },
  };
}
export async function knownPair(c, a, b) {
  return Boolean(
    (await mutual(c, a, b)) ||
    (
      await c.query(
        "SELECT 1 FROM afterhours.pair_cards WHERE first_id=$1 AND second_id=$2 LIMIT 1",
        pair([a, b]),
      )
    ).rows.length,
  );
}
/** Every pair at the table already knows each other. */
export async function knownGroup(c, ids) {
  const unique = pair(ids);
  for (let i = 0; i < unique.length; i++)
    for (let j = i + 1; j < unique.length; j++)
      if (!(await knownPair(c, unique[i], unique[j]))) return false;
  return unique.length > 1;
}
/** The mood must sit within every player's own play preference. */
export function ceilingProblem(people, known, heat) {
  const ceiling = Math.min(
    ...people.map((p) => heatRank[p.preferences?.ceiling ?? "bold"]),
  );
  return heatRank[heat] > ceiling && (!known || heat === "afterdark");
}
export async function enforceGroupCeilings(c, ids, plan) {
  const people = await groupAllowed(c, ids),
    known = await knownGroup(c, ids);
  if (ceilingProblem(people, known, plan.heat))
    throw fail(
      "That mood is above one of your play preferences. Choose something lighter.",
      409,
    );
}
export async function enforceCeilings(c, a, b, plan) {
  const people = await pairAllowed(c, a, b),
    known = await knownPair(c, a, b);
  const ceiling = Math.min(
    ...people.map((p) => heatRank[p.preferences?.ceiling ?? "bold"]),
  );
  if (heatRank[plan.heat] > ceiling && (!known || plan.heat === "afterdark"))
    throw fail(
      "That mood is above one of your play preferences. Choose something lighter.",
      409,
    );
}
export const reviewer = (user) =>
  (process.env.AFTERHOURS_REVIEWERS ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean)
    .includes(user.email.toLowerCase());
export function requireReviewer(user) {
  if (!reviewer(user))
    throw fail("This page is only available to the reviewer.", 403);
}
export async function blockPair(c, me, target) {
  const ids = pair([me, target]);
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    `afterhours-pair:${ids.join(":")}`,
  ]);
  const rooms = (
    await c.query(
      `SELECT r.id FROM afterhours.online_rooms r WHERE r.status<>'closed' AND EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND m.profile_id=$1 AND m.active) AND EXISTS(SELECT 1 FROM afterhours.online_members m WHERE m.room_id=r.id AND m.profile_id=$2 AND m.active) ORDER BY r.id FOR UPDATE`,
      [me, target],
    )
  ).rows;
  await c.query(
    "INSERT INTO afterhours.player_blocks(blocker_id,blocked_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
    [me, target],
  );
  await c.query(
    "UPDATE afterhours.online_rooms SET status='closed',revision=revision+1 WHERE id=ANY($1::uuid[])",
    [rooms.map((r) => r.id)],
  );
  await c.query(
    "UPDATE afterhours.play_requests SET status='cancelled',responded_at=now() WHERE status='pending' AND ((sender_id=$1 AND recipient_id=$2) OR(sender_id=$2 AND recipient_id=$1))",
    [me, target],
  );
  await c.query(
    "DELETE FROM afterhours.regulars WHERE first_id=$1 AND second_id=$2",
    ids,
  );
  await c.query(
    "DELETE FROM afterhours.regular_choices WHERE night_id IN(SELECT id FROM afterhours.nights WHERE first_id=$1 AND second_id=$2)",
    ids,
  );
  await c.query(
    "DELETE FROM afterhours.daily_cards WHERE first_id=$1 AND second_id=$2",
    ids,
  );
  await c.query(
    "UPDATE afterhours.scheduled_nights SET status='cancelled' WHERE (sender_id=$1 AND recipient_id=$2) OR(sender_id=$2 AND recipient_id=$1)",
    [me, target],
  );
  await c.query(
    "UPDATE afterhours.mail_outbox SET status='cancelled' WHERE status='pending' AND ((recipient_id=$1 AND peer_id=$2) OR(recipient_id=$2 AND peer_id=$1))",
    [me, target],
  );
  const companion = (
    await c.query("SELECT * FROM afterhours.profiles WHERE id=$1", [target])
  ).rows[0];
  if (isCompanionProfile(companion)) {
    await c.query(
      "INSERT INTO afterhours.companion_relationships(profile_id,companion_key,blocked_at,memory_generation) VALUES($1,$2,now(),1) ON CONFLICT(profile_id,companion_key) DO UPDATE SET blocked_at=now(),memory_generation=companion_relationships.memory_generation+1",
      [me, companion.companion_key],
    );
    await c.query(
      "UPDATE afterhours.companion_actions SET status='cancelled',finished_at=now(),lease_until=NULL,lease_token=NULL WHERE profile_id=$1 AND companion_id=$2 AND status IN('pending','processing','prepared')",
      [me, target],
    );
  }
}
export function validatePreferences(input) {
  if (
    !input ||
    !(input.ceiling in heatRank) ||
    !["everyone", "played"].includes(input.photoVisibility) ||
    typeof input.emailAlerts !== "boolean" ||
    !Array.isArray(input.games) ||
    input.games.length > 12 ||
    !input.games.every((g) =>
      [
        "truth",
        "never",
        "likely",
        "rather",
        "lies",
        "knowme",
        "together",
        "bothsides",
        "takes",
        "meld",
        "whosaid",
        "rank",
      ].includes(g),
    ) ||
    !Array.isArray(input.languages) ||
    input.languages.length > 5 ||
    !input.languages.every(
      (l) => typeof l === "string" && /^[\p{L} -]{2,30}$/u.test(l),
    )
  )
    throw fail("Check your play preferences.");
  return {
    ceiling: input.ceiling,
    photoVisibility: input.photoVisibility,
    emailAlerts: input.emailAlerts,
    games: [...new Set(input.games)],
    languages: [...new Set(input.languages.map((l) => l.trim()))],
  };
}
export async function setFindable(c, id, visible) {
  if (typeof visible !== "boolean")
    throw fail("Choose whether other players can find you.");
  await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [
    `afterhours-discovery:${id}`,
  ]);
  await c.query(
    "UPDATE afterhours.profiles SET discovery_consent_at=now() WHERE id=$1",
    [id],
  );
  await c.query(
    "INSERT INTO afterhours.player_discovery(profile_id,discoverable) VALUES($1,$2) ON CONFLICT(profile_id) DO UPDATE SET discoverable=$2,available_until=CASE WHEN $2 THEN player_discovery.available_until ELSE NULL END",
    [id, visible],
  );
  if (!visible)
    await c.query(
      "UPDATE afterhours.play_requests SET status='cancelled',responded_at=now() WHERE recipient_id=$1 AND status='pending'",
      [id],
    );
}

/** Migration 018 is optional until companions are enabled on this database. */
export async function recordAnswerGame(c, room, profileId) {
  const available = await c.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema='afterhours' AND table_name='online_answers' AND column_name='game_kind'",
  );
  if (available.rows.length)
    await c.query(
      "UPDATE afterhours.online_answers SET game_kind=$4 WHERE room_id=$1 AND round_number=$2 AND profile_id=$3 AND game_kind IS NULL",
      [room.id, room.round_number, profileId, room.current_game],
    );
}
