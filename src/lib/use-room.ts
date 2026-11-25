import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { HttpRoom } from "./http-room";
import type { Session } from "./game";
/* oxlint-disable react/set-state-in-effect -- Connection state synchronizes with the external Socket.IO lifecycle. */
import {
  publicTable,
  type ChatMessage,
  type Member,
  type PublicTable,
  type RoomReply,
  type ChatPayload,
} from "./room-types";
import { readLocal, writeLocal } from "./storage";
import type { PlayerProfile } from "./profile";
import type { RoomNotice } from "./room-status";

function tabId(): string {
  try {
    const id =
      sessionStorage.getItem("afterhours:chat-client") ?? crypto.randomUUID();
    sessionStorage.setItem("afterhours:chat-client", id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}
function hostToken(id: string): string {
  const stored = readLocal<string>(
    `host:${id}`,
    "",
    (v) => typeof v === "string" && /^[a-f0-9-]{36}$/i.test(v),
  );
  if (stored) return stored;
  const key = crypto.randomUUID();
  writeLocal(`host:${id}`, key);
  return key;
}

export function useRoom(
  roomId: string,
  hostSession?: Session,
  profile?: PlayerProfile,
  onProfileNameChange?: (name: string) => void,
) {
  const [localName, setNameState] = useState(() =>
    readLocal(
      "chat-name",
      hostSession?.config.players[0] ?? "",
      (v) => typeof v === "string" && v.length <= 20,
    ),
  );
  const [clientId] = useState(tabId);
  const name = profile?.name || localName;
  const avatar = profile?.avatar ?? 0;
  const color = profile?.color ?? 0;
  const bio = profile?.bio ?? "";
  const [hostKey] = useState(() =>
    hostSession ? hostToken(roomId) : undefined,
  );
  const [status, setStatus] = useState<"connecting" | "connected" | "offline">(
    "connecting",
  );
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [table, setTable] = useState<PublicTable | null>(
    hostSession ? publicTable(hostSession) : null,
  );
  const [typing, setTyping] = useState<Member[]>([]);
  const [retry, setRetry] = useState(0);
  const socketRef = useRef<Socket | HttpRoom | null>(null);
  const latestSession = useRef(hostSession);
  const typingTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  useEffect(() => {
    latestSession.current = hostSession;
  }, [hostSession]);
  const append = useCallback((message: ChatMessage) => {
    setMessages((previous) =>
      previous.some((m) => m.id === message.id)
        ? previous
        : [...previous.slice(-119), message],
    );
  }, []);
  useEffect(() => {
    if (!name.trim()) {
      setStatus("offline");
      return;
    }
    setStatus("connecting");
    setError("");
    const socket = import.meta.env.PROD
      ? new HttpRoom()
      : io({
          transports: ["websocket", "polling"],
          reconnection: true,
          timeout: 8000,
        });
    socketRef.current = socket;
    const timers = typingTimers.current;
    let disposed = false;
    const join = () => {
      socket
        .timeout(10000)
        .emit(
          "room:join",
          { roomId, clientId, name, profile: { avatar, color, bio } },
          (err: Error | null, reply: RoomReply) => {
            if (disposed) return;
            if (err || !reply?.ok) {
              setError(
                reply?.error ??
                  "The room is taking a little longer to connect.",
              );
              setStatus("offline");
              return;
            }
            setMessages(reply.messages ?? []);
            setMembers(reply.members ?? []);
            setTable(reply.state ?? null);
            setStatus("connected");
            setError("");
          },
        );
    };
    socket.on("connect", () => {
      const current = latestSession.current;
      if (hostKey && current)
        socket
          .timeout(10000)
          .emit(
            "room:host",
            { roomId, hostKey, state: publicTable(current) },
            (err: Error | null, reply: RoomReply) => {
              if (disposed) return;
              if (err || !reply?.ok) {
                setError(reply?.error ?? "The table could not connect.");
                setStatus("offline");
                return;
              }
              join();
            },
          );
      else join();
    });
    socket.on("connect_error", () => {
      setStatus("offline");
      setError("Chat is offline. Your game is still here.");
    });
    socket.on("disconnect", () => {
      if (!disposed) {
        setStatus("offline");
        setMembers([]);
        setTyping([]);
      }
    });
    socket.on("chat:message", append);
    socket.on("room:presence", (people: Member[]) => setMembers(people));
    socket.on("room:state", (state: PublicTable) => setTable(state));
    socket.on("room:expired", () => {
      setError("This room has closed. Ask the host for a new night.");
      setStatus("offline");
    });
    socket.on("chat:typing", (person: Member & { active: boolean }) => {
      if (person.id === clientId) return;
      const previous = timers.get(person.id);
      clearTimeout(previous);
      setTyping((people) =>
        person.active
          ? [...people.filter((p) => p.id !== person.id), person]
          : people.filter((p) => p.id !== person.id),
      );
      if (person.active)
        timers.set(
          person.id,
          setTimeout(
            () =>
              setTyping((people) => people.filter((p) => p.id !== person.id)),
            2800,
          ),
        );
    });
    return () => {
      disposed = true;
      socket.disconnect();
      socketRef.current = null;
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, [roomId, name, clientId, hostKey, append, retry, avatar, color, bio]);
  useEffect(() => {
    if (hostSession && status === "connected") {
      const state = publicTable(hostSession);
      setTable(state);
      socketRef.current?.emit("room:update", state);
    }
  }, [hostSession, status]);

  const send = useCallback(
    (payload: ChatPayload): Promise<boolean> =>
      new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket?.connected || status !== "connected") {
          setError("Reconnect before sending. Your draft is still here.");
          resolve(false);
          return;
        }
        setError("");
        socket
          .timeout(12000)
          .emit(
            "chat:send",
            { ...payload, id: crypto.randomUUID() },
            (err: Error | null, reply: RoomReply) => {
              if (err || !reply?.ok) {
                setError(
                  reply?.error ?? "That didn’t send. Give it another try.",
                );
                resolve(false);
                return;
              }
              if (reply.message) append(reply.message);
              resolve(true);
            },
          );
      }),
    [status, append],
  );
  const setName = (value: string) => {
    const clean = value.trim().slice(0, 20);
    if (clean) {
      setNameState(clean);
      writeLocal("chat-name", clean);
      onProfileNameChange?.(clean);
    }
  };
  const setTypingStatus = useCallback((active: boolean) => {
    socketRef.current?.emit("chat:typing", active);
  }, []);
  return {
    roomId,
    localOnly: true,
    clientId,
    name,
    setName,
    status,
    error,
    clearError: () => setError(""),
    messages,
    members,
    table,
    typing,
    send,
    setTyping: setTypingStatus,
    reconnect: () => setRetry((v) => v + 1),
  };
}
export type RoomConnection = Omit<ReturnType<typeof useRoom>, "localOnly"> & {
  /** Plain-language trouble with this player's connection or seat (online rooms). */
  notice?: RoomNotice | null;
  inviteUrl?: string;
  localOnly?: boolean;
  uploadProgress?: number | null;
  cancelUpload?: () => void;
};
