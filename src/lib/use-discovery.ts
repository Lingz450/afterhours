import { useCallback, useEffect, useRef, useState } from "react";
import { onlineRequest } from "./account";
import type { OnlineProfile } from "../components/AccountGate";
import type { Heat, Mode } from "../data/prompts";

export interface NudgeConfig {
  edition?: 1 | 2 | 3;
  preset?: "first-deal" | "custom";
  warmup?: boolean;
  opener?: string | null;
  mode: Mode;
  heat: Heat;
  deep: boolean;
  rounds: number;
}
export interface DiscoveredPlayer extends OnlineProfile {
  online: boolean;
  busy: boolean;
  availableUntil?: string | null;
  plan?: NudgeConfig | null;
  preferences?: { ceiling: Heat; games: string[]; languages: string[] };
}
export interface PlayRequest {
  id: string;
  direction: "incoming" | "outgoing";
  status: "pending" | "accepted" | "declined" | "cancelled" | "expired";
  player: OnlineProfile;
  config: NudgeConfig;
  createdAt: string;
  expiresAt: string;
  roomId: string | null;
}
export interface DiscoveryState {
  ceiling?: Heat;
  discoveryChosen?: boolean;
  availableUntil?: string | null;
  activeRoomId: string | null;
  discoverable: boolean;
  busy: boolean;
  requests: PlayRequest[];
  blocked: OnlineProfile[];
}
const message = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Could not reach the players. Try again.";

export function useDiscovery(profileId: string) {
  const [data, setData] = useState<DiscoveryState | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const sequence = useRef(0);
  const applied = useRef(0);
  const mounted = useRef(true);
  const working = useRef(false);
  const accept = useCallback((next: DiscoveryState, at: number) => {
    if (!mounted.current || at < applied.current) return;
    applied.current = at;
    setData(next);
    setError("");
  }, []);
  const refresh = useCallback(
    async (heartbeat = false, signal?: AbortSignal) => {
      const at = ++sequence.current;
      const next = await onlineRequest(
        "/api/online/discovery",
        heartbeat ? { action: "heartbeat" } : undefined,
        signal,
      );
      accept(next, at);
    },
    [accept],
  );
  useEffect(() => {
    mounted.current = true;
    const abort = new AbortController();
    let polling = false;
    const poll = async () => {
      if (document.visibilityState !== "visible" || polling || working.current)
        return;
      polling = true;
      try {
        await refresh(true, abort.signal);
      } catch (error) {
        if (!abort.signal.aborted) setError(message(error));
      } finally {
        polling = false;
      }
    };
    void poll();
    const timer = setInterval(() => void poll(), 20000);
    document.addEventListener("visibilitychange", poll);
    return () => {
      mounted.current = false;
      abort.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", poll);
    };
  }, [profileId, refresh]);
  const action = useCallback(
    async (name: string, input: Record<string, unknown> = {}) => {
      if (working.current) return null;
      working.current = true;
      setPending(name);
      setError("");
      const at = ++sequence.current;
      try {
        const next = await onlineRequest("/api/online/discovery", {
          action: name,
          ...input,
        });
        accept(next, at);
        return next as DiscoveryState;
      } catch (error) {
        if (mounted.current) setError(message(error));
        return null;
      } finally {
        working.current = false;
        if (mounted.current) setPending("");
      }
    },
    [accept],
  );
  return { data, error, pending, action, refresh };
}
export type DiscoveryConnection = ReturnType<typeof useDiscovery>;
