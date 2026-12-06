import { allGames } from "./connection-games.mjs";
import { randomBytes, createHash } from "node:crypto";
import { onlineError as fail } from "./account-auth.mjs";
import { event } from "./product-metrics.mjs";
import { isCompanionProfile } from "./product-common.mjs";
import { partyReady } from "./room-rules.mjs";

// Which games a "mix" rotates through. Older clients keep the four classics.
export const gameRoster = (edition) =>
  edition >= 2 ? allGames : ["truth", "never", "likely", "rather"];

export function validateRoomConfig(config) {
  if (
    !config ||
    ![...allGames, "mix"].includes(config.mode) ||
    !["chill", "bold", "afterdark"].includes(config.heat) ||
    ![8, 16, 24].includes(config.rounds) ||
    typeof config.deep !== "boolean" ||
    (config.edition !== undefined && ![1, 2, 3].includes(config.edition)) ||
    (config.preset !== undefined &&
      !["first-deal", "custom"].includes(config.preset)) ||
    (config.warmup !== undefined && typeof config.warmup !== "boolean")
  )
    throw fail("Choose a game, mood and number of rounds.");
  return {
    mode: config.preset === "first-deal" ? "mix" : config.mode,
    heat:
      config.preset === "first-deal" || config.warmup ? "chill" : config.heat,
    rounds: config.preset === "first-deal" ? 8 : config.rounds,
    deep: config.preset === "first-deal" ? false : config.deep,
    edition: config.edition ?? 1,
    ...(config.edition === 3
      ? { preset: config.preset ?? "custom", warmup: config.warmup === true }
      : {}),
  };
}

export async function createAccountRoom(
  c,
  hostId,
  input,
  guestId,
  via = guestId ? "nudge" : "invite",
) {
  const config = validateRoomConfig(input);
  // A mix of every game, or a single party game, needs migration 017.
  const roster =
    config.edition >= 2
      ? config.preset === "first-deal"
        ? [
            "rather",
            "never",
            "likely",
            "truth",
            "lies",
            "knowme",
            "together",
            "bothsides",
          ]
        : await partyReady(c, config.mode, allGames)
      : ["truth", "never", "likely", "rather"];
  const profiles = await c.query(
    "SELECT * FROM afterhours.profiles WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE",
    [[hostId, ...(guestId ? [guestId] : [])]],
  );
  if (
    profiles.rows.some(
      (p) => p.id === hostId && (isCompanionProfile(p) || p.is_companion),
    )
  )
    throw fail("AI companions cannot host a room.", 403);
  const companion = profiles.rows.find(
    (p) => p.id === guestId && isCompanionProfile(p),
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
      "INSERT INTO afterhours.online_rooms(host_profile_id,invite_hash,mode,intensity,deep,max_rounds,game_roster,experience_version,extras) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *",
      [
        hostId,
        createHash("sha256").update(invite).digest("hex"),
        config.mode,
        config.heat,
        config.deep,
        config.rounds,
        roster,
        config.edition === 3 ? 3 : 2,
        config.edition === 3
          ? {
              preset: config.preset,
              warmup: config.warmup,
              via,
              ...(companion
                ? {
                    companion: {
                      key: companion.companion_key,
                      profileId: companion.id,
                      status: "idle",
                      pending: false,
                      warmup: false,
                      keepOnJoin: true,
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
            }
          : {},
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
  if (room.experience_version >= 3)
    await event(
      c,
      "table_created",
      `${room.night_id}:created`,
      null,
      room.night_id,
      {
        game: room.mode,
        mood: room.intensity,
        rounds: room.max_rounds,
        deep: room.deep,
        via,
      },
    );
  await c.query(
    "UPDATE afterhours.player_discovery SET available_until=NULL WHERE profile_id=ANY($1::uuid[])",
    [[hostId, ...(guestId ? [guestId] : [])]],
  );
  return { room, invite };
}
