// Both Sides helpers. Each player's answer is one string, "self:other": the
// option they picked for themselves, then the option they picked for their
// partner (0 to 3 each).
export function parseBothSides(value: unknown) {
  const match = /^([0-3]):([0-3])$/.exec(String(value ?? ""));
  return match ? { self: Number(match[1]), other: Number(match[2]) } : null;
}

export function possessive(name: string, capital = false) {
  if (name === "you") return capital ? "Your" : "your";
  return `${name}’s`;
}

/**
 * Cards are written once and read about either player. {who} becomes "you" or
 * the partner's name; {whose} and {Whose} become "your" or "Jules’s".
 */
export function fillStem(stem: string, name: string) {
  return stem
    .replace(/\{who\}/g, name)
    .replace(/\{whose\}/g, possessive(name))
    .replace(/\{Whose\}/g, possessive(name, true));
}
