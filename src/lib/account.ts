import "./validation-config";
import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

const base = import.meta.env.VITE_NEON_AUTH_URL;
export const accountClient = base
  ? createAuthClient(`${location.origin}/api/auth`, {
      adapter: BetterAuthReactAdapter({
        fetchOptions: { credentials: "include" },
      }),
    })
  : null;
let cachedToken = "";
let validUntil = 0;
let tokenRequest: Promise<string> | null = null;
let generation = 0;
export function clearAccountToken() {
  generation++;
  cachedToken = "";
  validUntil = 0;
  tokenRequest = null;
}
export async function accountToken(force = false): Promise<string> {
  if (!accountClient) throw new Error("Online sign-in is not configured yet.");
  if (!force && cachedToken && Date.now() < validUntil) return cachedToken;
  if (tokenRequest && !force) return tokenRequest;
  const currentGeneration = generation;
  tokenRequest = (async () => {
    // This SDK release shares its /token cache with get-session, whose token
    // is opaque here. Fetch Neon's JWT endpoint through the official proxy.
    const response = await fetch("/api/auth/token", {
      credentials: "same-origin",
      cache: "no-store",
    });
    const data = await response.json();
    const token = data?.token;
    if (
      !response.ok ||
      typeof token !== "string" ||
      token.split(".").length !== 3
    )
      throw new Error("Sign in again to reconnect.");
    if (currentGeneration !== generation)
      throw new Error("Your sign-in changed. Try again.");
    cachedToken = token;
    validUntil = Date.now() + 8 * 60 * 1000;
    return cachedToken;
  })();
  const pending = tokenRequest;
  try {
    return await pending;
  } finally {
    if (tokenRequest === pending) tokenRequest = null;
  }
}
export async function onlineRequest(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  raw = false,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await accountToken(attempt === 1);
    const response = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Afterhours-Edition": "2",
        // Tells the server this tab can render Both Sides. Older tabs omit it
        // and are asked to reload before entering rooms that include the game.
        "X-Afterhours-Games": "bothsides",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal,
    });
    if (response.status === 401 && attempt === 0) {
      clearAccountToken();
      continue;
    }
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new Error(data?.error ?? "The room is taking a moment. Try again.");
    }
    return raw ? response.arrayBuffer() : response.json();
  }
  throw new Error("Sign in again to reconnect.");
}
