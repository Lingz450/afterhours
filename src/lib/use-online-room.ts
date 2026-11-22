import { useCallback, useEffect, useRef, useState } from "react";
import { onlineRequest } from "./account";
import type { RoomConnection } from "./use-room";
import type { ChatMessage, Member, PublicTable } from "./room-types";
import type { GameId, Heat, Kind, Mode } from "../data/prompts";
import type { OnlineProfile } from "../components/AccountGate";
import type { NightProduct } from "./night-types";
import {
  encodeVoice,
  VOICE_PART_BYTES,
  VOICE_MAX_BYTES,
} from "./voice-transfer";

export interface OnlineAnswer {
  type: "choice" | "pass" | "done" | "voice" | "guess";
  /** Who Said It?: which writer a player picked for each line. */
  map?: Record<string, string>;
  audio?: string;
  mime?: string;
  duration?: number;
  value?: string | number;
  text?: string;
}
export interface OnlineState {
  serverTime?: number;
  receivedAt?: number;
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
  game: Mode | "lastcall";
  product?: NightProduct;
  phase:
    | "waiting"
    | "choose"
    | "compose"
    | "reflect"
    | "guess"
    | "answer"
    | "reveal"
    | "finished"
    | "closed";
  turnId: string | null;
  /** Who is playing this round. Anyone else joined during it and watches. */
  players?: string[];
  minPlayers?: number;
  capacity?: number;
  prompt: {
    id: string;
    kind: Kind | GameId | "lastcall";
    text: string;
    options?: string[];
    followUp?: string;
    theme?: string;
    drop?: { title: string; expiresAt: number };
    deep?: boolean;
    skipped?: boolean;
  } | null;
  exhausted: boolean;
  complete: boolean;
  responded: string[];
  yourAnswer: OnlineAnswer | null;
  choices: { id: string; answer: OnlineAnswer }[];
  outcome?: {
    passed: boolean;
    correctIndex?: number;
    guessedRight?: boolean;
    /** Two truths and a lie, How well do you know me: each guesser and whether they were right. */
    guessers?: { id: string; right: boolean }[];
    rightCount?: number;
    matched?: boolean;
    /** We belong together: players grouped by the answer they chose, biggest group first. */
    groups?: { value: string | number; ids: string[] }[];
    everyone?: boolean;
    /** Hot Takes: who chose each of the four steps, and how the room split. */
    steps?: { value: number; ids: string[] }[];
    agree?: number;
    disagree?: number;
    split?: boolean;
    unanimous?: boolean;
    /** Mind Meld: words more than one player typed. */
    melds?: { word: string; ids: string[] }[];
    /** Rank It: the room's order, points per item, and who ranked alike. */
    consensus?: number[];
    totals?: number[];
    closest?: { id: string; match: number }[];
    twins?: { a: string; b: string; match: number } | null;
    /** Who Said It?: the writers, each player's score, and how often each line was spotted. */
    reveal?: { index: number; authorId: string; text: string }[];
    scores?: { id: string; right: number; of: number }[];
    caught?: { id: string; caught: number; of: number }[];
    /** Both Sides: for each player, their own pick and their partner's pick about them. */
    views?: { id: string; self: number; seen: number; same: boolean }[];
    matches?: number;
  } | null;
  choicesComplete?: boolean;
  /** Who Said It?: the shuffled lines, with no writers, and which one is yours. */
  lines?: { index: number; text: string }[];
  yourLine?: number | null;
  yourReflection?: OnlineAnswer | null;
  reflectionResponded?: string[];
  reflections?: { id: string; answer: OnlineAnswer }[];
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
  const [rawState, setState] = useState<OnlineState | null>(null);
  const [clock, setClock] = useState(0);
  const until =
    (rawState?.receivedAt ?? 0) +
    Math.max(
      0,
      (rawState?.product?.revealAt ?? 0) - (rawState?.serverTime ?? 0),
    );
  useEffect(() => {
    if (!rawState?.product?.revealAt) return;
    const timer = setTimeout(
      () => setClock(Date.now()),
      Math.max(0, until - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [until, rawState?.product?.revealAt]);
  const hold =
    rawState &&
    ["reveal", "reflect"].includes(rawState.phase) &&
    clock < until &&
    Boolean(rawState.product?.revealAt);
  const state: OnlineState | null = hold
    ? {
        ...rawState,
        phase:
          rawState.product?.revealKind === "reflections" ? "reflect" : "answer",
        choices:
          rawState.product?.revealKind === "reflections"
            ? rawState.choices
            : [],
        reflections: [],
        outcome:
          rawState.product?.revealKind === "reflections"
            ? rawState.outcome
            : null,
        complete: false,
        choicesComplete: rawState.product?.revealKind === "reflections",
      }
    : rawState;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<RoomConnection["status"]>("connecting");
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [retry, setRetry] = useState(0);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const sendAbort = useRef<AbortController | null>(null);
  const audio = useRef(new Map<string, ArrayBuffer>());
  const failedAudio = useRef(new Map<string, string>());
  const sequence = useRef(0);
  const pendingMessage = useRef<{ fingerprint: string; id: string } | null>(
    null,
  );
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTyping = useRef(0);
  const inviteUrl = `${location.origin}/?online=${roomId}${invite ? `&invite=${encodeURIComponent(invite)}` : ""}`;
  const accept = useCallback((next: OnlineState) => {
    const receivedAt = Date.now();
    setClock(receivedAt);
    setState((old) =>
      old && old.revision > next.revision ? old : { ...next, receivedAt },
    );
  }, []);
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
          if (
            message.type === "voice" &&
            !audio.current.has(message.id) &&
            !failedAudio.current.has(message.id)
          ) {
            try {
              if ((message.bytes ?? 0) > 2097152) {
                if (message.bytes! > VOICE_MAX_BYTES)
                  throw new Error("This voice note is too large.");
                const data = new Uint8Array(message.bytes!);
                for (
                  let offset = 0;
                  offset < data.length;
                  offset += VOICE_PART_BYTES
                ) {
                  const part = await onlineRequest(
                    "/api/online/room",
                    {
                      roomId,
                      action: "audio",
                      input: { id: message.id, offset },
                    },
                    abort.signal,
                    true,
                  );
                  if (
                    part.byteLength !==
                    Math.min(VOICE_PART_BYTES, data.length - offset)
                  )
                    throw new Error(
                      "The voice note download was interrupted. Try again.",
                    );
                  data.set(new Uint8Array(part), offset);
                }
                audio.current.set(message.id, data.buffer);
              } else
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
              if (!disposed) failedAudio.current.set(message.id, messageOf(e));
            }
          }
          hydrated.push({
            ...message,
            ...(audio.current.has(message.id)
              ? { data: audio.current.get(message.id) }
              : {}),
            ...(failedAudio.current.has(message.id)
              ? { audioError: failedAudio.current.get(message.id) }
              : {}),
          });
        }
        if (!disposed && requestSequence === sequence.current)
          setMessages(hydrated);
        const keep = new Set(hydrated.map((m) => m.id));
        for (const id of audio.current.keys())
          if (!keep.has(id)) audio.current.delete(id);
        for (const id of failedAudio.current.keys())
          if (!keep.has(id)) failedAudio.current.delete(id);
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
      const abort = new AbortController();
      sendAbort.current = abort;
      try {
        if (
          payload.type === "voice" &&
          payload.data.byteLength > VOICE_MAX_BYTES
        )
          throw new Error(
            "Voice notes can be up to 10 MB. Try a shorter recording.",
          );
        const bytes =
          payload.type === "text"
            ? new TextEncoder().encode(payload.text)
            : payload.data;
        const context = new TextEncoder().encode(
          JSON.stringify({
            type: payload.type,
            reply: payload.replyToId,
            card: payload.replyToCardId,
            mentions: payload.mentionIds,
            ...(payload.type === "voice"
              ? { mime: payload.mime, duration: payload.duration }
              : {}),
          }),
        );
        const content = new Uint8Array(context.length + bytes.byteLength);
        content.set(context);
        content.set(new Uint8Array(bytes), context.length);
        const fingerprint = Array.from(
          new Uint8Array(await crypto.subtle.digest("SHA-256", content)),
        )
          .map((n) => n.toString(16).padStart(2, "0"))
          .join("");
        if (
          !pendingMessage.current ||
          pendingMessage.current.fingerprint !== fingerprint
        )
          pendingMessage.current = { fingerprint, id: crypto.randomUUID() };
        const metadata = {
          type: payload.type,
          id: pendingMessage.current.id,
          replyToId: payload.replyToId,
          replyToCardId: payload.replyToCardId,
          mentionIds: payload.mentionIds,
        };
        let result;
        if (payload.type === "voice" && payload.data.byteLength > 2097152) {
          setUploadProgress(0);
          const upload = await request(
            "upload-start",
            {
              id: metadata.id,
              mime: payload.mime,
              duration: payload.duration,
              bytes: payload.data.byteLength,
            },
            abort.signal,
          );
          if (upload.complete) result = upload;
          else {
            const parts = Math.ceil(payload.data.byteLength / VOICE_PART_BYTES);
            for (let part = 0; part < parts; part++) {
              if (abort.signal.aborted)
                throw new DOMException("Cancelled", "AbortError");
              if (!upload.uploadedParts.includes(part))
                await request(
                  "upload-chunk",
                  {
                    uploadId: upload.uploadId,
                    part,
                    data: await encodeVoice(
                      payload.data.slice(
                        part * VOICE_PART_BYTES,
                        (part + 1) * VOICE_PART_BYTES,
                      ),
                    ),
                  },
                  abort.signal,
                );
              setUploadProgress((part + 1) / parts);
            }
            result = await request(
              "send",
              {
                ...metadata,
                uploadId: upload.uploadId,
                mime: payload.mime,
                duration: payload.duration,
              },
              abort.signal,
            );
          }
        } else
          result = await request(
            "send",
            {
              ...metadata,
              ...(payload.type === "text"
                ? { text: payload.text }
                : {
                    data: await encodeVoice(payload.data),
                    mime: payload.mime,
                    duration: payload.duration,
                  }),
            },
            abort.signal,
          );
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
        setError(
          abort.signal.aborted
            ? "Upload paused. Your recording is still here—send it again to resume."
            : messageOf(e),
        );
        return false;
      } finally {
        setUploadProgress(null);
        if (sendAbort.current === abort) sendAbort.current = null;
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
    members: state?.members ?? [],
    typing: state?.typing ?? [],
    table,
    send,
    uploadProgress,
    cancelUpload: () => sendAbort.current?.abort(),
    setTyping,
    reconnect: () => {
      failedAudio.current.clear();
      setRetry((v) => v + 1);
    },
  };
  return { state, error, pending, action, connection, inviteUrl };
}
