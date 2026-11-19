import { onlineError as fail } from "./account-auth.mjs";
import { normalizeAudioMime } from "./chat-metadata.mjs";
export const VOICE_MAX_BYTES = 10 * 1024 * 1024;
export const VOICE_PART_BYTES = 512 * 1024;
const uuid = (value) =>
  typeof value === "string" && /^[a-f0-9-]{36}$/i.test(value);
const durationValid = (value) =>
  Number.isFinite(value) && value > 0 && value <= 60;

export async function voiceUploadAction(c, room, author, action, input) {
  if (action === "upload-start") {
    const mime = normalizeAudioMime(input.mime);
    if (
      !uuid(input.id) ||
      !mime ||
      !durationValid(input.duration) ||
      !Number.isInteger(input.bytes) ||
      input.bytes < 1 ||
      input.bytes > VOICE_MAX_BYTES
    )
      throw fail("Voice notes can be up to 60 seconds and 10 MB.");
    const completed = (
      await c.query(
        "SELECT metadata FROM afterhours.online_messages WHERE room_id=$1 AND author_id=$2 AND client_message_id=$3",
        [room.id, author, input.id],
      )
    ).rows[0];
    if (completed) return { complete: true, message: completed.metadata };
    await c.query(
      "DELETE FROM afterhours.online_voice_uploads WHERE room_id=$1 AND author_id=$2 AND (expires_at<=now() OR client_message_id<>$3)",
      [room.id, author, input.id],
    );
    const upload = (
      await c.query(
        `INSERT INTO afterhours.online_voice_uploads(room_id,author_id,client_message_id,mime,duration,size_bytes,total_parts) VALUES($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT(room_id,author_id,client_message_id) DO UPDATE SET expires_at=now()+interval '10 minutes' RETURNING *`,
        [
          room.id,
          author,
          input.id,
          mime,
          input.duration,
          input.bytes,
          Math.ceil(input.bytes / VOICE_PART_BYTES),
        ],
      )
    ).rows[0];
    if (
      upload.mime !== mime ||
      upload.size_bytes !== input.bytes ||
      Math.abs(upload.duration - input.duration) > 0.01
    )
      throw fail("That recording changed. Start a new upload.", 409);
    const parts = (
      await c.query(
        "SELECT part FROM afterhours.online_voice_parts WHERE upload_id=$1 ORDER BY part",
        [upload.id],
      )
    ).rows.map((row) => row.part);
    return { uploadId: upload.id, uploadedParts: parts };
  }
  if (!uuid(input.uploadId)) throw fail("This voice upload is not valid.");
  const upload = (
    await c.query(
      "SELECT * FROM afterhours.online_voice_uploads WHERE id=$1 AND room_id=$2 AND author_id=$3 AND expires_at>now() FOR UPDATE",
      [input.uploadId, room.id, author],
    )
  ).rows[0];
  if (!upload)
    throw fail(
      "That upload has expired. Your recording can be sent again.",
      404,
    );
  if (action === "upload-cancel") {
    await c.query("DELETE FROM afterhours.online_voice_uploads WHERE id=$1", [
      upload.id,
    ]);
    return { cancelled: true };
  }
  if (action !== "upload-chunk") throw fail("Unknown upload action.");
  if (
    !Number.isInteger(input.part) ||
    input.part < 0 ||
    input.part >= upload.total_parts ||
    typeof input.data !== "string" ||
    input.data.length > 699052 ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(input.data)
  )
    throw fail("That voice-note chunk is not valid.");
  const data = Buffer.from(input.data, "base64");
  const expected = Math.min(
    VOICE_PART_BYTES,
    upload.size_bytes - input.part * VOICE_PART_BYTES,
  );
  if (data.length !== expected)
    throw fail("That voice-note chunk is incomplete. Try sending again.");
  const existing = (
    await c.query(
      "SELECT data FROM afterhours.online_voice_parts WHERE upload_id=$1 AND part=$2",
      [upload.id, input.part],
    )
  ).rows[0];
  if (existing && !existing.data.equals(data))
    throw fail("That voice-note chunk changed. Start a new upload.", 409);
  await c.query(
    "INSERT INTO afterhours.online_voice_parts(upload_id,part,data) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",
    [upload.id, input.part, data],
  );
  await c.query(
    "UPDATE afterhours.online_voice_uploads SET expires_at=now()+interval '10 minutes' WHERE id=$1",
    [upload.id],
  );
  return { received: input.part };
}

export async function uploadedVoice(c, room, author, input) {
  if (!uuid(input.uploadId)) throw fail("Invalid voice upload.");
  const upload = (
    await c.query(
      "SELECT * FROM afterhours.online_voice_uploads WHERE id=$1 AND room_id=$2 AND author_id=$3 AND client_message_id=$4 AND expires_at>now() FOR UPDATE",
      [input.uploadId, room.id, author, input.id],
    )
  ).rows[0];
  if (!upload)
    throw fail("That upload has expired. Send your recording again.", 404);
  if (
    normalizeAudioMime(input.mime) !== upload.mime ||
    !durationValid(input.duration) ||
    Math.abs(input.duration - upload.duration) > 0.01
  )
    throw fail("That recording changed. Start a new upload.", 409);
  const parts = (
    await c.query(
      "SELECT part,data FROM afterhours.online_voice_parts WHERE upload_id=$1 ORDER BY part",
      [upload.id],
    )
  ).rows;
  if (
    parts.length !== upload.total_parts ||
    parts.some((part, index) => part.part !== index)
  )
    throw fail(
      "The voice note is still uploading. Try again once it finishes.",
      409,
    );
  const audio = Buffer.concat(parts.map((part) => part.data));
  if (audio.length !== upload.size_bytes || audio.length > VOICE_MAX_BYTES)
    throw fail("The voice note is incomplete. Try sending it again.");
  return { audio, mime: upload.mime, duration: upload.duration };
}
