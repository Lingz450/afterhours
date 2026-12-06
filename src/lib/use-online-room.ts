import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { onlineRequest } from "./account";
import {
  AWAY_FOR_A_WHILE,
  TROUBLE_AFTER,
  classifyProblem,
  connectionNotice,
  isFatal,
  presenceNotice,
  retryDelay,
  type Departed,
  type RoomProblem,
} from "./room-status";
import type { RoomConnection } from "./use-room";
import type { ChatMessage, Member, PublicTable } from "./room-types";
import type { GameId, Heat, Kind, Mode } from "../data/prompts";
import type { OnlineProfile } from "../components/AccountGate";
import type { NightProduct } from "./night-types";
import type { CompanionRoomState } from "./companions";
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
  companion?: CompanionRoomState | null;
  serverTime?: number;
  receivedAt?: number;
  id: string;
  revision: number;
  hostId: string;
  you: string;
  members: (Member & {
    online: boolean;
    /** Left a two-player table but kept the seat. */
    left_room?: boolean;
  })[];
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
const subscribeOnline = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};
/** What the browser believes about this device's connection. */
export const useBrowserOnline = () =>
  useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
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
  const browserOnline = useBrowserOnline();
  // The failure behind trouble the player should hear about. A single bad
  // answer is not trouble (see TROUBLE_AFTER), so a blip shows nothing.
  const [problem, setProblem] = useState<RoomProblem | null>(null);
  const [error, setError] = useState("");
  const [departed, setDeparted] = useState<Departed[]>([]);
  const [longAway, setLongAway] = useState<string[]>([]);
  const awaySince = useRef(new Map<string, number>());
  const known = useRef<{
    members: { id: string; name: string; isCompanion?: boolean }[];
    hostId: string;
    revision: number;
  } | null>(null);
  // Set by the poll loop so an action that fails can ask "are we still there?"
  const wake = useRef<() => void>(() => {});
  const stopPolling = useRef<() => void>(() => {});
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
    const before = known.current;
    // A slow answer must not undo a newer one.
    if (before && before.revision > next.revision) return;
    const receivedAt = Date.now();
    setClock(receivedAt);
    setState({ ...next, receivedAt });
    // Who has gone since the last look: seats given up, not dropped signal.
    const seated = new Set(next.members.map((m) => m.id));
    const gone = (before?.members ?? []).filter(
      (m) => m.id !== next.you && !seated.has(m.id),
    );
    setDeparted((old) => {
      const kept = old.filter(
        (d) => !seated.has(d.id) && !gone.some((g) => g.id === d.id),
      );
      return gone.length === 0 && kept.length === old.length
        ? old
        : [
            ...kept,
            ...gone.map((g) => ({
              id: g.id,
              name: g.name + (g.isCompanion ? " (AI companion)" : ""),
              round: next.round,
              wasHost: before?.hostId === g.id,
            })),
          ];
    });
    known.current = {
      members: next.members.map((m) => ({
        id: m.id,
        name: m.name,
        isCompanion: m.isCompanion,
      })),
      hostId: next.hostId,
      revision: next.revision,
    };
    for (const m of next.members) {
      if (m.isCompanion || m.online || m.id === next.you)
        awaySince.current.delete(m.id);
      else if (!awaySince.current.has(m.id))
        awaySince.current.set(m.id, receivedAt);
    }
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
    let stopped = false;
    let running = false;
    let joined = false;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController();
    const schedule = (delay: number) => {
      clearTimeout(timer);
      if (!disposed && !stopped) timer = setTimeout(() => void poll(), delay);
    };
    // Joining is repeated until it has worked once. A first attempt that failed
    // on a weak connection must not be followed by polls, which only work for
    // someone who is already seated.
    const poll = async () => {
      if (disposed || running || stopped) return;
      running = true;
      clearTimeout(timer);
      try {
        const data = await request(joined ? "poll" : "join", {}, abort.signal);
        if (disposed) return;
        joined = true;
        failures = 0;
        accept(data.room);
        setProblem(null);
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
              // No signal is not a broken voice note: leave it to load on the next look.
              if (
                !disposed &&
                !abort.signal.aborted &&
                !classifyProblem(e).kind.startsWith("network")
              )
                failedAudio.current.set(message.id, messageOf(e));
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
        if (disposed || abort.signal.aborted) return;
        const next = classifyProblem(e);
        if (isFatal(next.kind)) {
          stopped = true;
          setProblem(next);
        } else if (++failures >= TROUBLE_AFTER) setProblem(next);
      } finally {
        running = false;
        schedule(retryDelay(failures, document.hidden, Math.random()));
      }
    };
    // Coming back to the page, or the network coming back, should not wait out
    // a slow retry.
    const nudge = () => {
      if (!document.hidden) void poll();
    };
    wake.current = nudge;
    stopPolling.current = () => {
      stopped = true;
      clearTimeout(timer);
    };
    const onVisible = () => {
      if (!document.hidden) void poll();
    };
    window.addEventListener("online", nudge);
    window.addEventListener("focus", nudge);
    window.addEventListener("pageshow", nudge);
    document.addEventListener("visibilitychange", onVisible);
    void poll();
    return () => {
      disposed = true;
      abort.abort();
      clearTimeout(timer);
      window.removeEventListener("online", nudge);
      window.removeEventListener("focus", nudge);
      window.removeEventListener("pageshow", nudge);
      document.removeEventListener("visibilitychange", onVisible);
      if (typingTimer.current) clearTimeout(typingTimer.current);
    };
  }, [roomId, request, retry, accept]);
  // Someone who has been away a while: the host is offered a way to carry on.
  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      const next = [...awaySince.current]
        .filter(([, since]) => now - since >= AWAY_FOR_A_WHILE)
        .map(([id]) => id)
        .sort();
      setLongAway((old) =>
        old.length === next.length && old.every((id, i) => id === next[i])
          ? old
          : next,
      );
    }, 5000);
    return () => clearInterval(timer);
  }, []);
  // A message about what went wrong with one action fades by itself.
  useEffect(() => {
    if (!error) return;
    const timer = setTimeout(() => setError(""), 9000);
    return () => clearTimeout(timer);
  }, [error]);
  /** What to do when something the player did did not go through. */
  const failed = useCallback((e: unknown) => {
    const next = classifyProblem(e);
    if (isFatal(next.kind)) {
      stopPolling.current();
      setProblem(next);
    } else if (next.kind === "network" || next.kind === "server") {
      setError(
        "That didn’t go through. Nothing is lost. Try again in a moment.",
      );
      wake.current();
    } else setError(next.message);
  }, []);
  const status: RoomConnection["status"] =
    problem || !browserOnline ? "offline" : state ? "connected" : "connecting";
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
        failed(e);
        return false;
      } finally {
        setPending("");
      }
    },
    [request, accept, pending, failed],
  );
  const send: RoomConnection["send"] = useCallback(
    async (payload) => {
      if (status !== "connected") {
        setError(
          browserOnline
            ? "We’re reconnecting. Your draft is still here, so send it once we’re back."
            : "You’re offline. Your draft is still here, so send it once you’re back.",
        );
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
        if (abort.signal.aborted)
          setError(
            "Upload paused. Your recording is still here—send it again to resume.",
          );
        else if (
          payload.type === "voice" &&
          classifyProblem(e).kind === "network"
        ) {
          setError(
            "Your voice note didn’t finish uploading. Your recording is still here, and sending it again picks up where it stopped.",
          );
          wake.current();
        } else failed(e);
        return false;
      } finally {
        setUploadProgress(null);
        if (sendAbort.current === abort) sendAbort.current = null;
      }
    },
    [request, status, browserOnline, failed],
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
  const notice = connectionNotice({
    browserOnline,
    problem,
    hasInvite: Boolean(invite),
    isHost: Boolean(state) && state?.hostId === profile.id,
  });
  // While this player cannot see the room, what others are doing is unknown.
  const presence =
    state && !notice
      ? presenceNotice({
          you: state.you,
          hostId: state.hostId,
          members: state.members.map((m) => ({
            id: m.id,
            name: m.name,
            online: m.online,
            left: m.left_room,
          })),
          departed,
          round: state.round,
          longAway,
        })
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
    notice,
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
      setError("");
      setRetry((v) => v + 1);
    },
  };
  return {
    state,
    error,
    dismissError: () => setError(""),
    pending,
    action,
    connection,
    inviteUrl,
    notice,
    presence,
  };
}
