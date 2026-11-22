import { onlineError } from "./account-auth.mjs";
import limits from "../src/data/room-limits.json" with { type: "json" };

// How many players a room holds. Two is the least a game needs; anyone with the
// invite link can join up to the cap. Nudges from Find players still make a
// room of two, which others can join if the host shares the link.
export const MIN_PLAYERS = limits.min;
export const MAX_PLAYERS = limits.max;

// Games that only make sense between exactly two people.
export const TWO_PLAYER_GAMES = ["bothsides"];
// The four party games added after Both Sides. Rooms for them need the database
// to accept their mode names (migration 017).
export const MORE_GAMES = ["takes", "meld", "whosaid", "rank"];
// How many players a game needs. Anything not listed takes two to the cap.
export const GAME_SIZES = {
  bothsides: { min: 2, max: 2 },
  // Everyone guesses who wrote which line, which needs at least two other lines.
  whosaid: { min: 3, max: MAX_PLAYERS },
};
/**
 * Rooms for the party games need migration 017. Until it is applied they are
 * left out of mixes and refused plainly instead of failing in the database.
 */
export async function partyReady(c, mode, roster) {
  const ready = await hasMoreGames(c);
  if (!ready && MORE_GAMES.includes(mode))
    throw onlineError(
      "That game arrives with the next update. Pick another game for now.",
      409,
    );
  return ready ? roster : roster.filter((g) => !MORE_GAMES.includes(g));
}
export const maxPlayersFor = (mode) => GAME_SIZES[mode]?.max ?? MAX_PLAYERS;
export const minPlayersFor = (mode) => GAME_SIZES[mode]?.min ?? MIN_PLAYERS;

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
  roster.filter((g) => {
    const size = GAME_SIZES[g];
    return !size || (count >= size.min && count <= size.max);
  });
/** Why a room of this size cannot play this mode, or null if it can. */
export function sizeProblem(mode, count) {
  if (count < MIN_PLAYERS)
    return "At least two signed-in players must join before starting.";
  if (count > MAX_PLAYERS)
    return `A room holds up to ${MAX_PLAYERS} players.`;
  if (TWO_PLAYER_GAMES.includes(mode) && count !== 2)
    return "Both Sides is for exactly two players. Pick another game for this many, or mix it up.";
  if (count < minPlayersFor(mode))
    return "Who Said It? needs at least three players. Add someone, or pick another game.";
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

let moreKnown = false;
let moreCheckedAt = 0;
/**
 * The party games need migration 017, which lets the database store their mode
 * names. Until it is applied they are left out of mixes and refused clearly,
 * rather than failing with a database error.
 */
export async function hasMoreGames(c) {
  if (moreKnown) return true;
  if (Date.now() - moreCheckedAt < 60000) return false;
  moreCheckedAt = Date.now();
  const found = await c.query(
    "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname='online_rooms_mode_check'",
  );
  moreKnown = found.rows.some((row) => String(row.def).includes("'whosaid'"));
  return moreKnown;
}
