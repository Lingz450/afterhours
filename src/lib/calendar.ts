// RFC 5545 text escaping and UTF-8-safe line folding. Links never carry a seat
// secret, room identifier, or private game settings into shared calendars.
const escape = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
const stamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
function fold(line: string) {
  const lines: string[] = [];
  let part = "";
  for (const char of line) {
    if (new TextEncoder().encode(part + char).length > 73) {
      lines.push(part);
      part = " " + char;
    } else part += char;
  }
  lines.push(part);
  return lines.join("\r\n");
}
export function calendarFile({
  id,
  title,
  startsAt,
}: {
  id: string;
  title: string;
  startsAt: string;
}) {
  const start = new Date(startsAt);
  if (!Number.isFinite(start.getTime()))
    throw new Error("Choose a valid date.");
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Afterhours//Game Night//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${id}@afterhours.casa`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(new Date(start.getTime() + 3600000))}`,
      `SUMMARY:${escape(title)}`,
      "DESCRIPTION:Open your game night from Your people.",
      "URL:https://afterhours.casa/",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
export function downloadCalendar(input: {
  id: string;
  title: string;
  startsAt: string;
}) {
  const url = URL.createObjectURL(
    new Blob([calendarFile(input)], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "game-night.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
