import { randomInt } from "node:crypto";
import { pair, isCompanionProfile } from "./product-common.mjs";
export async function pairHistory(c, members) {
  const ids = pair(members.map((m) => m.id));
  // Shared personas have no individual history: another player must never influence this draw.
  const humanIds = pair(
    members
      .filter((m) => !m.isCompanion && !isCompanionProfile(m))
      .map((m) => m.id),
  );
  await c.query(
    "SELECT id FROM afterhours.profiles WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [ids],
  );
  // Shared card history is kept per pair. A bigger table has no single pair,
  // so there it relies on what each person has seen on their own.
  const together = new Set(
    ids.length === 2
      ? (
          await c.query(
            "SELECT card_id FROM afterhours.pair_cards WHERE first_id=$1 AND second_id=$2",
            ids,
          )
        ).rows.map((r) => r.card_id)
      : [],
  );
  const individual = (
    await c.query(
      "SELECT card_id,first_seen_at AS at FROM afterhours.played_cards WHERE profile_id=ANY($1::uuid[]) UNION ALL SELECT card_id,played_at AS at FROM afterhours.played_connection_cards WHERE profile_id=ANY($1::uuid[])",
      [humanIds],
    )
  ).rows;
  const seen = new Map();
  for (const row of individual) {
    const prev = seen.get(row.card_id) ?? { count: 0, last: 0 };
    seen.set(row.card_id, {
      count: prev.count + 1,
      last: Math.max(prev.last, new Date(row.at).getTime()),
    });
  }
  return { ids, humanIds, together, seen };
}
export function freshChoice(candidates, history) {
  const unseen = candidates.filter((q) => !history.seen.has(q.id));
  if (unseen.length) return unseen[randomInt(unseen.length)];
  return (
    [...candidates].sort(
      (a, b) =>
        history.seen.get(a.id).count - history.seen.get(b.id).count ||
        history.seen.get(a.id).last - history.seen.get(b.id).last,
    )[0] ?? null
  );
}
export async function rememberPair(c, ids, id) {
  if (ids.length !== 2) return;
  await c.query(
    "INSERT INTO afterhours.pair_cards(first_id,second_id,card_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [...ids, id],
  );
}
export async function drawClassicPair(c, room, members, kind) {
  const history = await pairHistory(c, members);
  const rows = (
    await c.query(
      `SELECT id,kind,prompt,option_a,option_b,spicy,adult FROM afterhours.cards WHERE owner_profile_id IS NULL AND kind=$1 AND intensity=$2 AND(spicy OR NOT deep OR $3) AND(NOT adult OR $2='afterdark') AND NOT(id=ANY($4::text[]))`,
      [kind, room.intensity, room.deep, room.used_cards],
    )
  ).rows.filter((q) => !history.together.has(q.id));
  const priority = rows.filter((q) => q.spicy);
  const row = freshChoice(priority.length ? priority : rows, history);
  if (!row) return null;
  room.current_card = {
    id: row.id,
    kind: row.kind,
    text: row.prompt,
    ...(row.option_a ? { options: [row.option_a, row.option_b] } : {}),
  };
  room.used_cards.push(row.id);
  await rememberPair(c, history.ids, row.id);
  await c.query(
    "INSERT INTO afterhours.played_cards(profile_id,card_id) SELECT unnest($1::uuid[]),$2 ON CONFLICT DO NOTHING",
    [history.humanIds, row.id],
  );
  return room.current_card;
}
