import { useCallback, useEffect, useRef, useState } from "react";
import { onlineRequest } from "./account";
import type { RoomConnection } from "./use-room";
import type { ChatMessage, Member, PublicTable } from "./room-types";
import type { GameId, Heat, Kind, Mode } from "../data/prompts";
import type { OnlineProfile } from "../components/AccountGate";

export interface OnlineAnswer {
  type: "choice" | "pass" | "done";
  value?: string | number;
  text?: string;
}
export interface OnlineState {
  id: string;
  revision: number;
  hostId: string;
  you: string;
  members: (Member & { online: boolean })[];
  typing: Member[];
  mode: Mode;
  heat: Heat;
  deep: boolean;
  round: number;
  rounds: number;
  game: Mode;
  phase: "waiting" | "choose" | "answer" | "reveal" | "finished" | "closed";
  turnId: string | null;
  prompt: {
    id: string;
    kind: Kind;
    text: string;
    options?: [string, string];
  } | null;
  exhausted: boolean;
  complete: boolean;
  responded: string[];
  yourAnswer: OnlineAnswer | null;
  choices: { id: string; answer: OnlineAnswer }[];
  messages: ChatMessage[];
}
const messageOf = (e: unknown) =>
  e instanceof Error ? e.message : "The room is taking a moment. Try again.";
export function useOnlineRoom(
  roomId: string,
  invite: string,
  profile: OnlineProfile,
  onNameChange: (name: string) => Promise<void>,
) {
  const [state, setState] = useState<OnlineState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<RoomConnection["status"]>("connecting");
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [retry, setRetry] = useState(0);
  const audio = useRef(new Map<string, ArrayBuffer>());
  const sequence = useRef(0);
  const pendingMessage = useRef<{ fingerprint: string; id: string } | null>(
    null,
  );
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTyping = useRef(0);
  const inviteUrl = `${location.origin}/?online=${roomId}${invite ? `&invite=${encodeURIComponent(invite)}` : ""}`;
  const accept = useCallback(
    (next: OnlineState) =>
      setState((old) => (old && old.revision > next.revision ? old : next)),
    [],
  );
  const request = useCallback(
    (action: string, input: unknown = {}, signal?: AbortSignal) =>
      onlineRequest(
        "/api/online/room",
        { roomId, invite, action, input },
        signal,
      ),
    [roomId, invite],
  );
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const abort = new AbortController();
    const poll = async (initial: boolean) => {
      try {
        const data = await request(initial ? "join" : "poll", {}, abort.signal);
        if (disposed) return;
        accept(data.room);
        setStatus("connected");
        setError("");
        const requestSequence = ++sequence.current;
        const hydrated: ChatMessage[] = [];
        for (const message of data.room.messages as ChatMessage[]) {
          if (message.type === "voice" && !audio.current.has(message.id)) {
            try {
              audio.current.set(
                message.id,
                await onlineRequest(
                  "/api/online/room",
                  { roomId, action: "audio", input: { id: message.id } },
                  abort.signal,
                  true,
                ),
              );
            } catch (e) {
              if (!disposed) setError(messageOf(e));
            }
          }
          hydrated.push({
            ...message,
            ...(audio.current.has(message.id)
              ? { data: audio.current.get(message.id) }
              : {}),
          });
        }
        if (!disposed && requestSequence === sequence.current)
          setMessages(hydrated);
        const keep = new Set(hydrated.map((m) => m.id));
        for (const id of audio.current.keys())
          if (!keep.has(id)) audio.current.delete(id);
      } catch (e) {
        if (!disposed) {
          setStatus("offline");
          setError(messageOf(e));
        }
      } finally {
        if (!disposed)
          timer = setTimeout(
            () => void poll(false),
            document.hidden ? 5000 : 1400,
          );
      }
    };
    void poll(true);
    return () => {
      disposed = true;
      abort.abort();
      clearTimeout(timer);
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, [roomId, request, retry, accept]);
  const action = useCallback(
    async (name: string, input: unknown = {}) => {
      if (pending) return false;
      setPending(name);
      setError("");
      try {
        const data = await request(name, input);
        if (data.room) accept(data.room);
        return true;
      } catch (e) {
        setError(messageOf(e));
        return false;
      } finally {
        setPending("");
      }
    },
    [request, accept, pending],
  );
  const send: RoomConnection["send"] = useCallback(
    async (payload) => {
      if (status !== "connected") {
        setError("Reconnect before sending. Your draft is still here.");
        return false;
      }
      try {
        let encoded: string | undefined;
        const bytes =
          payload.type === "text"
            ? new TextEncoder().encode(payload.text)
            : payload.data;
        const fingerprint = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        )
          .map((n) => n.toString(16).padStart(2, "0"))
          .join("");
        if (
          !pendingMessage.current ||
          pendingMessage.current.fingerprint !== fingerprint
        )
          pendingMessage.current = { fingerprint, id: crypto.randomUUID() };
        if (payload.type === "voice")
          encoded = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(",")[1]);
            reader.onerror = () =>
              reject(new Error("Could not read that recording."));
            reader.readAsDataURL(new Blob([payload.data]));
          });
        const result = await request("send", {
          ...payload,
          id: pendingMessage.current.id,
          ...(encoded ? { data: encoded } : {}),
        });
        const message: ChatMessage = {
          ...result.message,
          ...(payload.type === "voice" ? { data: payload.data } : {}),
        };
        if (payload.type === "voice")
          audio.current.set(message.id, payload.data);
        sequence.current++;
        setMessages((old) =>
          old.some((m) => m.id === message.id)
            ? old
            : [...old.slice(-119), message],
        );
        pendingMessage.current = null;
        setError("");
        return true;
      } catch (e) {
        setError(messageOf(e));
        return false;
      }
    },
    [request, status],
  );
  const setTyping = useCallback(
    (active: boolean) => {
      if (typingTimer.current) clearTimeout(typingTimer.current);
      if (active) {
        if (Date.now() - lastTyping.current > 1200) {
          lastTyping.current = Date.now();
          void request("typing", { active: true }).catch(() => {});
        }
      } else
        typingTimer.current = setTimeout(
          () => void request("typing", { active: false }).catch(() => {}),
          350,
        );
    },
    [request],
  );
  const table: PublicTable | null =
    state && state.phase !== "waiting"
      ? {
          players: state.members.map((m) => m.name),
          game: (state.game === "mix" ? "truth" : state.game) as GameId,
          heat: state.heat,
          round: state.round,
          rounds: state.rounds,
          finished: ["finished", "closed"].includes(state.phase),
          prompt: state.prompt,
        }
      : null;
  const connection: RoomConnection = {
    roomId,
    inviteUrl,
    clientId: profile.id,
    name: profile.name,
    setName: (name) => {
      void onNameChange(name).catch((e) => setError(messageOf(e)));
    },
    status,
    error,
    clearError: () => setError(""),
    messages,
    members: state?.members.filter((m) => m.online) ?? [],
    typing: state?.typing ?? [],
    table,
    send,
    setTyping,
    reconnect: () => setRetry((v) => v + 1),
  };
  return { state, error, pending, action, connection, inviteUrl };
}
