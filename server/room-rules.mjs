import limits from "../src/data/room-limits.json" with { type: "json" };

// How many players a room holds. Two is the least a game needs; anyone with the
// invite link can join up to the cap. Nudges from Find players still make a
// room of two, which others can join if the host shares the link.
export const MIN_PLAYERS = limits.min;
export const MAX_PLAYERS = limits.max;

// Games that only make sense between exactly two people.
export const TWO_PLAYER_GAMES = ["bothsides"];

/**
 * Who takes part in the current round. Someone who joins mid-game watches the
 * round that is on the table and plays from the next one. Outside a live game
 * (the lounge and the end screen) everyone is in.
 * `joined_round` is the round that was on the table when they sat down; a
 * member without it (an older room) has always been in.
 */
export function roundPlayers(room, members) {
  if (room.status !== undefined && room.status !== "playing") return members;
  const round = Math.max(room.round_number ?? 1, 1);
  return members.filter((m) => (m.joined_round ?? 0) < round);
}
/** The player whose turn it is this round (truth or dare, who writes, who is guessed). */
export function actorOf(room, members) {
  const players = roundPlayers(room, members);
  return players.length
    ? players[(room.turn_index ?? 0) % players.length]
    : undefined;
}
/** The games a mix can deal to this many players. */
export const gamesFor = (roster, count) =>
  count === 2 ? roster : roster.filter((g) => !TWO_PLAYER_GAMES.includes(g));
/** Why a room of this size cannot play this mode, or null if it can. */
export function sizeProblem(mode, count) {
  if (count < MIN_PLAYERS)
    return "At least two signed-in players must join before starting.";
  if (count > MAX_PLAYERS)
    return `A room holds up to ${MAX_PLAYERS} players.`;
  if (TWO_PLAYER_GAMES.includes(mode) && count !== 2)
    return "Both Sides is for exactly two players. Pick another game for this many, or mix it up.";
  return null;
}

let joinRoundKnown = false;
let joinRoundCheckedAt = 0;
/**
 * Mid-game joining needs migration 016 (online_members.joined_round). Until it
 * has been applied the lobby still takes up to the cap, and a game that is
 * already running just asks people to join the next room, as before.
 */
export async function hasJoinRound(c) {
  if (joinRoundKnown) return true;
  if (Date.now() - joinRoundCheckedAt < 60000) return false;
  joinRoundCheckedAt = Date.now();
  const found = await c.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema='afterhours' AND table_name='online_members' AND column_name='joined_round'",
  );
  joinRoundKnown = found.rows.length > 0;
  return joinRoundKnown;
}
