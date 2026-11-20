import type { BeforeSendEvent } from "@vercel/analytics/react";

// Afterhours is a single-page app. Count visits without sending room IDs,
// invitation/reset tokens, query strings, fragments, or custom event data.
export function privatePageView(
  event: BeforeSendEvent,
): BeforeSendEvent | null {
  if (event.type !== "pageview") return null;
  try {
    const url = new URL(event.url);
    if (!["https:", "http:"].includes(url.protocol)) return null;
    return { type: "pageview", url: `${url.origin}/` };
  } catch {
    return null;
  }
}
