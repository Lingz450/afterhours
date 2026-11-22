import { gameRoster, validateRoomConfig } from "./create-account-room.mjs";

/**
 * What a room looks like when its players carry on with another game in the
 * same room: same two people and chat, a fresh game, mood and length, and no
 * new invitation. The room returns to its lounge so both players can see what
 * is about to start before the host deals the first card.
 */
export function nextGameRoom(input) {
  const config = validateRoomConfig(input);
  return {
    mode: config.mode,
    intensity: config.heat,
    deep: config.deep,
    max_rounds: config.rounds,
    game_roster: gameRoster(config.edition),
    status: "waiting",
    round_number: 0,
    turn_index: 0,
    current_game: null,
    current_card: null,
    used_cards: [],
    exhausted: false,
    round_secret: null,
  };
}
