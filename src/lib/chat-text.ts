import type { Member } from "./room-types";
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function mentionedMembers(
  text: string,
  members: Pick<Member, "id" | "name">[],
  excludeId?: string,
) {
  return members.filter(
    (member) =>
      member.id !== excludeId &&
      new RegExp(
        `(^|[\\s(])@${escape(member.name)}(?=$|[\\s.,!?;:)])`,
        "iu",
      ).test(text),
  );
}
export function mentionParts(
  text: string,
  mentions: { id: string; name: string }[] = [],
) {
  const tokens = [...mentions].sort((a, b) => b.name.length - a.name.length);
  if (!tokens.length) return [{ text, mention: false }];
  const expression = new RegExp(
    `(@(?:${tokens.map((m) => escape(m.name)).join("|")}))(?=$|[\\s.,!?;:)])`,
    "giu",
  );
  return text.split(expression).map((part) => ({
    text: part,
    mention: tokens.some(
      (m) => part.toLowerCase() === `@${m.name}`.toLowerCase(),
    ),
  }));
}
