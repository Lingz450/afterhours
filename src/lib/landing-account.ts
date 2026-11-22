import { useCallback, useEffect, useRef, useState } from "react";
import { isProfile, type PlayerProfile } from "./profile";
import { readLocal, writeLocal } from "./storage";

/** The signed-in account's profile, as the room header shows it. */
export type AccountProfile = PlayerProfile & { id: string };

const KEY = "account-profile";
const isAccountProfile = (value: unknown): value is AccountProfile =>
  isProfile(value) && typeof (value as AccountProfile).id === "string";

/** Remembers the signed-in profile on this device so the next page can draw the
    right avatar straight away, before the session has been checked. */
export function rememberAccountProfile(profile: AccountProfile) {
  writeLocal(KEY, profile);
}
export function forgetAccountProfile() {
  try {
    localStorage.removeItem(`afterhours:v1:${KEY}`);
  } catch {
    // Storage can be blocked; nothing was remembered then either.
  }
}
class SignedOut extends Error {}
const remembered = () => readLocal<AccountProfile | null>(KEY, null, isAccountProfile);

export type LandingAccount =
  | { phase: "loading"; profile: null }
  | { phase: "signed-out"; profile: null }
  | { phase: "signed-in"; profile: AccountProfile };

/**
 * The landing page's view of the account. It uses the same verified online
 * profile as the rooms, never the old local profile. While the session loads
 * it shows the remembered profile (if this device has one) or a neutral
 * placeholder, so the wrong avatar never flashes.
 */
export function useLandingAccount() {
  const [state, setState] = useState<LandingAccount>(() => {
    const known = remembered();
    return known
      ? { phase: "signed-in", profile: known }
      : { phase: "loading", profile: null };
  });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    // With nothing remembered, a session check that hangs falls back to the
    // signed-out header (and switches to the profile if the check lands later).
    const patience = setTimeout(
      () =>
        setState((now) =>
          now.phase === "loading" ? { phase: "signed-out", profile: null } : now,
        ),
      8000,
    );
    void (async () => {
      try {
        const { accountClient, onlineRequest } = await import("./account");
        if (!accountClient) throw new Error("not configured");
        const session = await accountClient.getSession();
        const user = session.data?.user;
        if (!session.error && !user?.emailVerified) throw new SignedOut();
        if (session.error) throw new Error(session.error.message);
        const data = await onlineRequest("/api/online/account");
        if (!data?.adultConfirmed || !isAccountProfile(data.profile))
          throw new SignedOut();
        rememberAccountProfile(data.profile);
        if (alive.current) setState({ phase: "signed-in", profile: data.profile });
      } catch (error) {
        // Only a real "not signed in" forgets the profile. A network hiccup keeps
        // what this device already knows.
        if (error instanceof SignedOut) forgetAccountProfile();
        if (alive.current)
          setState((now) =>
            error instanceof SignedOut || now.phase === "loading"
              ? { phase: "signed-out", profile: null }
              : now,
          );
      }
    })();
    return () => {
      alive.current = false;
      clearTimeout(patience);
    };
  }, []);
  const save = useCallback(async (next: PlayerProfile) => {
    const { onlineRequest } = await import("./account");
    const data = await onlineRequest("/api/online/account", {
      ...next,
      adultConfirmed: true,
    });
    rememberAccountProfile(data.profile);
    setState({ phase: "signed-in", profile: data.profile });
  }, []);
  return { account: state, save };
}
