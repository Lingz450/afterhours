import { createHash, randomUUID } from "node:crypto";
import { publicState } from "./realtime.mjs";

const uuid = (v) =>
  typeof v === "string" &&
  /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
const hash = (v) => createHash("sha256").update(v).digest("hex");
const mimeTypes = new Set([
  "audio/webm",
  "audio/webm;codecs=opus",
  "audio/ogg",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/mp4;codecs=mp4a.40.2",
]);
const fail = (message, status = 400) =>
  Object.assign(new Error(message), { status });
export async function expireRooms(pool) {
  await pool.query(
    "UPDATE afterhours.play_requests SET status='expired',responded_at=now() WHERE status='pending' AND expires_at<now()",
  );
  await pool.query(
    "DELETE FROM afterhours.play_requests WHERE created_at<now()-interval '7 days'",
  );
  await pool.query(
    "DELETE FROM afterhours.online_voice_uploads WHERE expires_at < now()",
  );
  await pool.query(
    "DELETE FROM afterhours.live_rooms WHERE expires_at < now() OR touched_at < now()-interval '30 minutes'",
  );
  await pool.query(
    "DELETE FROM afterhours.online_rooms WHERE expires_at < now() OR touched_at < now()-interval '30 minutes'",
  );
}

// Short HTTP requests work across serverless instances; PostgreSQL is the source
// of truth. Row locks serialize room mutations, including retry deduplication.
export function attachRoomApi(app, pool) {
  app.post("/api/room", async (req, res) => {
    if (!pool)
      return res
        .status(503)
        .json({ ok: false, error: "Room sync is not configured." });
    const b = req.body;
    if (!uuid(b?.roomId))
      return res.status(400).json({ ok: false, error: "Invalid room." });
    let c;
    try {
      if (["poll", "audio"].includes(b.action)) {
        if (!uuid(b.clientId) || !uuid(b.memberKey))
          throw fail("Reconnect to the room before sending.", 401);
        const values = [b.roomId, b.clientId, hash(b.memberKey)];
        if (b.action === "audio") {
          if (!uuid(b.input?.id)) throw fail("Invalid voice note.");
          const note = (
            await pool.query(
              `SELECT msg.audio FROM afterhours.live_messages msg
            JOIN afterhours.live_rooms r ON r.id=msg.room_id
            JOIN afterhours.live_members m ON m.room_id=r.id AND m.client_id=$2 AND m.secret_hash=$3
            WHERE r.id=$1 AND msg.id=$4 AND r.expires_at>now() AND r.touched_at>now()-interval '30 minutes' AND msg.audio IS NOT NULL`,
              [...values, b.input.id],
            )
          ).rows[0];
          if (!note) throw fail("This voice note is no longer available.", 404);
          res.setHeader("Content-Type", "application/octet-stream");
          return res.send(note.audio);
        }
        const result = (
          await pool.query(
            `WITH touch AS (
          UPDATE afterhours.live_rooms SET touched_at=now() WHERE id=$1 AND expires_at>now() AND touched_at>now()-interval '30 minutes'
          AND EXISTS(SELECT 1 FROM afterhours.live_members WHERE room_id=$1 AND client_id=$2 AND secret_hash=$3) RETURNING state
        ), me AS (
          UPDATE afterhours.live_members SET seen_at=now() WHERE room_id=$1 AND client_id=$2 AND EXISTS(SELECT 1 FROM touch) RETURNING profile
        ) SELECT touch.state,
          coalesce((SELECT jsonb_agg(profile) FROM afterhours.live_members WHERE room_id=$1 AND (seen_at>now()-interval '20 seconds' OR client_id=$2)), '[]') AS members,
          coalesce((SELECT jsonb_agg(profile) FROM afterhours.live_members WHERE room_id=$1 AND seen_at>now()-interval '20 seconds' AND typing_at>now()-interval '3 seconds'), '[]') AS typing,
          coalesce((SELECT jsonb_agg(metadata ORDER BY created_at,id) FROM afterhours.live_messages WHERE room_id=$1), '[]') AS messages
          FROM touch,me`,
            values,
          )
        ).rows[0];
        if (!result)
          throw fail("This room is unavailable. Try reconnecting.", 403);
        return res.json({ ok: true, ...result });
      }
      c = await pool.connect();
      await c.query("BEGIN");
      // Also lock creation of this room when no row exists yet.
      await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [b.roomId]);
      let room = (
        await c.query(
          "SELECT * FROM afterhours.live_rooms WHERE id=$1 FOR UPDATE",
          [b.roomId],
        )
      ).rows[0];
      if (
        room &&
        (new Date(room.expires_at).getTime() < Date.now() ||
          new Date(room.touched_at).getTime() < Date.now() - 1800000)
      ) {
        await c.query("DELETE FROM afterhours.live_rooms WHERE id=$1", [
          b.roomId,
        ]);
        room = null;
      }
      const input = b.input;
      if (b.action === "host") {
        const state = publicState(input?.state);
        if (!uuid(input?.hostKey) || !state)
          throw fail("This table could not be opened.");
        if (room && room.host_hash !== hash(input.hostKey))
          throw fail("This table belongs to another host.", 403);
        if (!room) {
          const creator = hash(
            `${req.headers["x-forwarded-for"]?.split(",")[0] ?? req.socket.remoteAddress}|${req.headers["user-agent"] ?? ""}`,
          );
          const count = (
            await c.query(
              "SELECT count(*)::int AS n FROM afterhours.live_rooms WHERE creator_hash=$1 AND expires_at>now()",
              [creator],
            )
          ).rows[0].n;
          if (count >= 10)
            throw fail(
              "You have a few tables open already. Come back in a little while.",
              429,
            );
          await c.query(
            "INSERT INTO afterhours.live_rooms(id,host_hash,creator_hash,state) VALUES($1,$2,$3,$4)",
            [b.roomId, hash(input.hostKey), creator, state],
          );
        } else
          await c.query(
            "UPDATE afterhours.live_rooms SET state=$2,touched_at=now() WHERE id=$1",
            [b.roomId, state],
          );
        await c.query("COMMIT");
        return res.json({ ok: true });
      }
      if (!room)
        throw fail(
          "This room has closed. Ask the host to open a new night.",
          404,
        );
      if (!uuid(b.clientId) || !uuid(b.memberKey))
        throw fail("Reconnect to the room before sending.", 401);
      const existing = (
        await c.query(
          "SELECT * FROM afterhours.live_members WHERE room_id=$1 AND client_id=$2",
          [b.roomId, b.clientId],
        )
      ).rows[0];
      if (existing && existing.secret_hash !== hash(b.memberKey))
        throw fail("This room identity could not be verified.", 403);
      if (b.action === "join") {
        if (!uuid(b.hostKey) || room.host_hash !== hash(b.hostKey))
          throw fail(
            "Remote play now requires a verified account. Choose Play online.",
            403,
          );
        if (
          typeof input?.name !== "string" ||
          !input.name.trim() ||
          input.name.length > 20
        )
          throw fail("Choose a name up to 20 characters.");
        const count = (
          await c.query(
            "SELECT count(*)::int AS n FROM afterhours.live_members WHERE room_id=$1 AND seen_at>now()-interval '20 seconds'",
            [b.roomId],
          )
        ).rows[0].n;
        if (!existing && count >= 12)
          throw fail("This room already has 12 people.");
        const p = input.profile;
        const profile = {
          id: b.clientId,
          name: input.name.trim(),
          avatar:
            Number.isInteger(p?.avatar) && p.avatar >= 0 && p.avatar < 6
              ? p.avatar
              : 0,
          color:
            Number.isInteger(p?.color) && p.color >= 0 && p.color < 6
              ? p.color
              : 0,
          bio: typeof p?.bio === "string" ? p.bio.trim().slice(0, 120) : "",
        };
        await c.query(
          "INSERT INTO afterhours.live_members(room_id,client_id,secret_hash,profile) VALUES($1,$2,$3,$4) ON CONFLICT(room_id,client_id) DO UPDATE SET profile=$4,seen_at=now()",
          [b.roomId, b.clientId, hash(b.memberKey), profile],
        );
      } else if (!existing)
        throw fail("Reconnect to the room before sending.", 401);
      if (b.action === "update") {
        if (!uuid(b.hostKey) || room.host_hash !== hash(b.hostKey))
          throw fail("Only the host can change this card.", 403);
        const state = publicState(input);
        if (!state) throw fail("Invalid table state.");
        await c.query("UPDATE afterhours.live_rooms SET state=$2 WHERE id=$1", [
          b.roomId,
          state,
        ]);
        room.state = state;
      } else if (b.action === "send") {
        if (!uuid(input?.id)) throw fail("That message could not be sent.");
        const duplicate = (
          await c.query(
            "SELECT metadata FROM afterhours.live_messages WHERE room_id=$1 AND author_id=$2 AND client_message_id=$3",
            [b.roomId, b.clientId, input.id],
          )
        ).rows[0];
        if (duplicate) {
          await c.query("COMMIT");
          return res.json({ ok: true, message: duplicate.metadata });
        }
        if (
          existing.last_sent_at &&
          Date.now() - new Date(existing.last_sent_at).getTime() < 400
        )
          throw fail("Give that last message a moment to land.", 429);
        const message = {
          id: randomUUID(),
          clientMessageId: input.id,
          authorId: b.clientId,
          author: existing.profile.name,
          authorAvatar: existing.profile.avatar,
          authorColor: existing.profile.color,
          time: Date.now(),
          round: room.state.round,
          type: input.type,
        };
        let audio = null;
        if (input.type === "text") {
          if (
            typeof input.text !== "string" ||
            !input.text.trim() ||
            input.text.length > 1000
          )
            throw fail("Keep messages between 1 and 1,000 characters.");
          message.text = input.text.trim();
        } else if (input.type === "voice") {
          if (
            typeof input.data !== "string" ||
            input.data.length > 2796204 ||
            !/^[A-Za-z0-9+/]*={0,2}$/.test(input.data) ||
            !mimeTypes.has(input.mime) ||
            !Number.isFinite(input.duration) ||
            input.duration <= 0 ||
            input.duration > 60
          )
            throw fail("Voice notes can be up to 60 seconds and 2 MB.");
          audio = Buffer.from(input.data, "base64");
          if (!audio.length || audio.length > 2097152)
            throw fail("That voice note is too large.");
          message.mime = input.mime;
          message.duration = input.duration;
        } else throw fail("That message type is not supported.");
        await c.query(
          "INSERT INTO afterhours.live_messages(id,room_id,author_id,client_message_id,metadata,audio) VALUES($1,$2,$3,$4,$5,$6)",
          [message.id, b.roomId, b.clientId, input.id, message, audio],
        );
        await c.query(
          "UPDATE afterhours.live_members SET last_sent_at=now() WHERE room_id=$1 AND client_id=$2",
          [b.roomId, b.clientId],
        );
        // Keep at most 120 messages and 16 MB of audio per room.
        await c.query(
          `DELETE FROM afterhours.live_messages WHERE room_id=$1 AND id IN (
          SELECT id FROM (SELECT id,row_number() OVER w AS n,sum(coalesce(octet_length(audio),0)) OVER w AS bytes FROM afterhours.live_messages WHERE room_id=$1 WINDOW w AS (ORDER BY created_at DESC,id DESC)) q WHERE n>120 OR bytes>16777216)`,
          [b.roomId],
        );
        await c.query(
          "UPDATE afterhours.live_rooms SET touched_at=now() WHERE id=$1",
          [b.roomId],
        );
        await c.query("COMMIT");
        return res.json({ ok: true, message });
      } else if (b.action === "audio") {
        if (!uuid(input?.id)) throw fail("Invalid voice note.");
        const note = (
          await c.query(
            "SELECT audio FROM afterhours.live_messages WHERE room_id=$1 AND id=$2 AND audio IS NOT NULL",
            [b.roomId, input.id],
          )
        ).rows[0];
        if (!note) throw fail("This voice note has expired.", 404);
        await c.query("COMMIT");
        res.setHeader("Content-Type", "application/octet-stream");
        return res.send(note.audio);
      } else if (b.action === "typing") {
        await c.query(
          "UPDATE afterhours.live_members SET typing_at=CASE WHEN $3 THEN now() ELSE NULL END WHERE room_id=$1 AND client_id=$2",
          [b.roomId, b.clientId, input === true],
        );
        await c.query("COMMIT");
        return res.json({ ok: true });
      } else if (b.action === "leave") {
        await c.query(
          "UPDATE afterhours.live_members SET seen_at=now()-interval '1 minute',typing_at=NULL WHERE room_id=$1 AND client_id=$2",
          [b.roomId, b.clientId],
        );
        await c.query("COMMIT");
        return res.json({ ok: true });
      } else if (!["join", "poll", "update"].includes(b.action))
        throw fail("Unknown room request.");
      if (b.action === "update") {
        await c.query(
          "UPDATE afterhours.live_rooms SET touched_at=now() WHERE id=$1",
          [b.roomId],
        );
        await c.query("COMMIT");
        return res.json({ ok: true });
      }
      await c.query(
        "UPDATE afterhours.live_members SET seen_at=now() WHERE room_id=$1 AND client_id=$2",
        [b.roomId, b.clientId],
      );
      await c.query(
        "UPDATE afterhours.live_rooms SET touched_at=now() WHERE id=$1",
        [b.roomId],
      );
      const members = (
        await c.query(
          "SELECT profile,typing_at>now()-interval '3 seconds' AS typing FROM afterhours.live_members WHERE room_id=$1 AND seen_at>now()-interval '20 seconds'",
          [b.roomId],
        )
      ).rows;
      const messages = (
        await c.query(
          "SELECT metadata FROM afterhours.live_messages WHERE room_id=$1 ORDER BY created_at,id",
          [b.roomId],
        )
      ).rows.map((r) => r.metadata);
      await c.query("COMMIT");
      res.json({
        ok: true,
        state: room.state,
        members: members.map((r) => r.profile),
        messages,
        typing: members.filter((r) => r.typing).map((r) => r.profile),
      });
    } catch (error) {
      if (c) await c.query("ROLLBACK").catch(() => {});
      res.status(error.status ?? 503).json({
        ok: false,
        error: error.status
          ? error.message
          : "The room is taking a moment. Try reconnecting.",
      });
    } finally {
      c?.release();
    }
  });
}
