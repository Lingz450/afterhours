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
/** Why a request did not get an answer: the device could not reach the server. */
const unreachable = (timeout = false) =>
  Object.assign(new Error("Could not reach Afterhours."), {
    network: true,
    timeout,
  });
export async function accountToken(force = false): Promise<string> {
  if (!accountClient) throw new Error("Online sign-in is not configured yet.");
  if (!force && cachedToken && Date.now() < validUntil) return cachedToken;
  if (tokenRequest && !force) return tokenRequest;
  const currentGeneration = generation;
  tokenRequest = (async () => {
    // This SDK release shares its /token cache with get-session, whose token
    // is opaque here. Fetch Neon's JWT endpoint through the official proxy.
    let response: Response;
    try {
      response = await fetch("/api/auth/token", {
        credentials: "same-origin",
        cache: "no-store",
      });
    } catch {
      throw unreachable();
    }
    // A server that is down is not the same as a sign-in that has ended.
    if (response.status >= 500)
      throw Object.assign(new Error("Afterhours is taking a moment."), {
        status: response.status,
      });
    const data = await response.json().catch(() => null);
    const token = data?.token;
    if (
      !response.ok ||
      typeof token !== "string" ||
      token.split(".").length !== 3
    )
      throw Object.assign(new Error("Sign in again to reconnect."), {
        status: 401,
        code: "signin_needed",
      });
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
/** A request that has not been answered after this long counts as not reaching the server. */
const REQUEST_TIMEOUT = 25000;
export async function onlineRequest(
  path: string,
  body?: unknown,
  signal?: AbortSignal,
  raw = false,
) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const token = await accountToken(attempt === 1);
    // A phone that moves between networks can leave a request hanging with no
    // answer at all. Give up on it so the caller can try again.
    const guard = new AbortController();
    let timedOut = false;
    const timer = raw
      ? undefined
      : setTimeout(() => {
          timedOut = true;
          guard.abort();
        }, REQUEST_TIMEOUT);
    const forward = () => guard.abort();
    if (signal?.aborted) guard.abort();
    else signal?.addEventListener("abort", forward, { once: true });
    let response: Response;
    try {
      response = await fetch(path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "X-Afterhours-Edition": "3",
          "X-Afterhours-Games": "bothsides,party",
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: guard.signal,
      });
    } catch (e) {
      // Cancelled on purpose (leaving the room, a new attempt): not a failure.
      if (signal?.aborted && !timedOut) throw e;
      throw unreachable(timedOut);
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", forward);
    }
    if (response.status === 401 && attempt === 0) {
      clearAccountToken();
      continue;
    }
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw Object.assign(
        new Error(data?.error ?? "The room is taking a moment. Try again."),
        { status: response.status, ...(data?.code ? { code: data.code } : {}) },
      );
    }
    try {
      return raw ? await response.arrayBuffer() : await response.json();
    } catch {
      throw unreachable();
    }
  }
  throw Object.assign(new Error("Sign in again to reconnect."), {
    status: 401,
    code: "signin_needed",
  });
}
