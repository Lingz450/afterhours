import { onlineError as fail } from "./account-auth.mjs";

export function normalizeAudioMime(value) {
  if (typeof value !== "string" || value.length > 120) return null;
  const match = value
    .trim()
    .toLowerCase()
    .match(
      /^audio\/(mp4|webm|ogg)(?:\s*;\s*codecs\s*=\s*(?:"([a-z0-9.]+)"|([a-z0-9.]+)))?$/,
    );
  if (!match) return null;
  const [, container, quotedCodec, bareCodec] = match;
  const codec = quotedCodec ?? bareCodec;
  const allowed =
    container === "mp4"
      ? ["mp4a.40.2", "mp4a.40.5", "mp4a.40.29", "aac", "opus"]
      : ["opus", ...(container === "ogg" ? ["vorbis"] : [])];
  if (codec && !allowed.includes(codec)) return null;
  return `audio/${container}${codec ? `;codecs=${codec}` : ""}`;
}

export function messageMentions(ids, members) {
  if (ids === undefined) return [];
  if (
    !Array.isArray(ids) ||
    ids.length > 2 ||
    ids.some(
      (id) =>
        typeof id !== "string" || !members.some((member) => member.id === id),
    )
  )
    throw fail("You can only mention people in this room.");
  return [...new Set(ids)].map((id) => {
    const member = members.find((member) => member.id === id);
    return {
      id,
      name: member.name,
      ...(member.isCompanion
        ? { isCompanion: true, companionKey: member.companionKey }
        : {}),
    };
  });
}

export function messageQuote(parent) {
  return {
    id: parent.id,
    authorId: parent.authorId,
    author: parent.author,
    ...(parent.authorIsCompanion
      ? {
          authorIsCompanion: true,
          authorCompanionKey: parent.authorCompanionKey,
        }
      : {}),
    type: parent.type,
    text:
      parent.type === "voice"
        ? "Voice note"
        : String(parent.text ?? "").slice(0, 180),
    ...(parent.type === "voice" ? { duration: parent.duration } : {}),
  };
}
