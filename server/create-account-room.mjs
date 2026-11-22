import { allGames } from "./connection-games.mjs";
import { randomBytes, createHash } from "node:crypto";
import { onlineError as fail } from "./account-auth.mjs";

// Which games a "mix" rotates through. Older clients keep the four classics.
export const gameRoster = (edition) =>
  edition === 2 ? allGames : ["truth", "never", "likely", "rather"];

export function validateRoomConfig(config) {
  if (
    !config ||
    ![...allGames, "mix"].includes(config.mode) ||
    !["chill", "bold", "afterdark"].includes(config.heat) ||
    ![8, 16, 24].includes(config.rounds) ||
    typeof config.deep !== "boolean" ||
    (config.edition !== undefined && ![1, 2].includes(config.edition))
  )
    throw fail("Choose a game, mood and number of rounds.");
  return {
    mode: config.mode,
    heat: config.heat,
    rounds: config.rounds,
    deep: config.deep,
    edition: config.edition ?? 1,
  };
}

export async function createAccountRoom(c, hostId, input, guestId) {
  const config = validateRoomConfig(input);
  await c.query(
    "SELECT id FROM afterhours.profiles WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [[hostId, ...(guestId ? [guestId] : [])]],
  );
  const count = (
    await c.query(
      "SELECT count(*)::int AS n FROM afterhours.online_rooms WHERE host_profile_id=$1 AND expires_at>now() AND status<>'closed'",
      [hostId],
    )
  ).rows[0].n;
  if (count >= 10)
    throw fail(
      "You already have several rooms open. Close one before making another.",
      429,
    );
  const invite = randomBytes(24).toString("base64url");
  const room = (
    await c.query(
      "INSERT INTO afterhours.online_rooms(host_profile_id,invite_hash,mode,intensity,deep,max_rounds,game_roster) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *",
      [
        hostId,
        createHash("sha256").update(invite).digest("hex"),
        config.mode,
        config.heat,
        config.deep,
        config.rounds,
        gameRoster(config.edition),
      ],
    )
  ).rows[0];
  await c.query(
    "INSERT INTO afterhours.online_members(room_id,profile_id,seat) VALUES($1,$2,0)",
    [room.id, hostId],
  );
  if (guestId)
    await c.query(
      "INSERT INTO afterhours.online_members(room_id,profile_id,seat) VALUES($1,$2,1)",
      [room.id, guestId],
    );
  return { room, invite };
}
