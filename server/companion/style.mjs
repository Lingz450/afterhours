export function splitBubbles(text) {
  const clean = Array.from(String(text ?? ""))
    .filter((c) => c === "\n" || c === "\t" || c.charCodeAt(0) >= 32)
    .join("")
    .trim()
    .slice(0, 700);
  if (!clean) return [];
  const parts = clean
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length <= 3
    ? parts
    : [...parts.slice(0, 2), parts.slice(2).join(" ").slice(0, 300)];
}
export function polishReply(text) {
  return String(text ?? "")
    .replace(
      /^(?:great question[!.]?|i(?:'d| would) be happy to[^.!?]*[.!?]|as an ai language model[^.!?]*[.!?])\s*/i,
      "",
    )
    .replace(/^\s*[-*]\s+/gm, "")
    .trim();
}
export function typingDelay(text, { random = Math.random } = {}) {
  return Math.round(
    Math.min(
      2800,
      Math.max(
        500,
        650 +
          String(text ?? "").length * 17 +
          Math.max(0, Math.min(1, random())) * 350,
      ),
    ),
  );
}
const clamp = (n) => Math.max(-3, Math.min(3, Number.isFinite(n) ? n : 0));
export function updateMood(current = {}, delta = {}) {
  return {
    ...Object.fromEntries(
      ["energy", "warmth", "playfulness"].map((k) => [
        k,
        clamp(Number(current[k] ?? 0) + Number(delta[k] ?? 0)),
      ]),
    ),
    annoyance: Math.max(
      0,
      clamp(Number(current.annoyance ?? 0) + Number(delta.annoyance ?? 0)),
    ),
  };
}
export const resetMood = (current) => ({
  ...Object.fromEntries(
    ["energy", "warmth", "playfulness"].map((k) => [
      k,
      clamp(Number(current?.[k] ?? 0) * 0.25),
    ]),
  ),
  annoyance: Math.max(0, clamp(Number(current?.annoyance ?? 0) * 0.25)),
});
