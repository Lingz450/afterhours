import { Server } from "socket.io";
import { randomUUID, timingSafeEqual } from "node:crypto";

const ROOM_RE = /^[a-f0-9-]{36}$/i;
const VOICE_TYPES = new Set([
  "audio/webm",
  "audio/webm;codecs=opus",
  "audio/ogg",
  "audio/ogg;codecs=opus",
  "audio/mp4",
  "audio/mp4;codecs=mp4a.40.2",
]);
const MAX_VOICE = 2 * 1024 * 1024;
const MAX_ROOM_BYTES = 16 * 1024 * 1024;
const safeProfile = (p) => ({
  avatar:
    Number.isInteger(p?.avatar) && p.avatar >= 0 && p.avatar <= 5
      ? p.avatar
      : 0,
  color:
    Number.isInteger(p?.color) && p.color >= 0 && p.color <= 5 ? p.color : 0,
  bio: typeof p?.bio === "string" ? p.bio.trim().slice(0, 120) : "",
});
const memberProfile = (m) => ({ id: m.clientId, name: m.name, ...m.profile });

const safeName = (value) =>
  typeof value === "string" ? value.trim().slice(0, 20) : "";
const sameSecret = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  a.length === b.length &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const publicState = (input) => {
  if (
    !input ||
    !Array.isArray(input.players) ||
    input.players.length < 2 ||
    input.players.length > 12
  )
    return null;
  if (!input.players.every((p) => safeName(p) && p.length <= 20)) return null;
  if (
    !["truth", "never", "likely", "rather"].includes(input.game) ||
    !["chill", "bold", "afterdark"].includes(input.heat)
  )
    return null;
  if (
    !Number.isInteger(input.round) ||
    input.round < 1 ||
    input.round > 24 ||
    ![8, 16, 24].includes(input.rounds)
  )
    return null;
  let prompt = null;
  if (input.prompt) {
    if (typeof input.prompt.text !== "string" || input.prompt.text.length > 500)
      return null;
    if (
      !["truth", "dare", "never", "likely", "rather"].includes(
        input.prompt.kind,
      )
    )
      return null;
    const options = input.prompt.options;
    if (
      options !== undefined &&
      (!Array.isArray(options) ||
        options.length !== 2 ||
        !options.every((p) => typeof p === "string" && p.length <= 240))
    )
      return null;
    prompt = {
      kind: input.prompt.kind,
      text: input.prompt.text,
      ...(options ? { options } : {}),
    };
  }
  return {
    players: input.players.map(safeName),
    game: input.game,
    heat: input.heat,
    round: input.round,
    rounds: input.rounds,
    finished: !!input.finished,
    prompt,
  };
};

export function attachRealtime(httpServer, options = {}) {
  const rooms = new Map();
  const io = new Server(httpServer, {
    maxHttpBufferSize: MAX_VOICE + 65536,
    serveClient: false,
    // Browser clients must originate on the same host. Non-browser clients have no Origin.
    allowRequest: (req, callback) => {
      const origin = req.headers.origin;
      try {
        callback(null, !origin || new URL(origin).host === req.headers.host);
      } catch {
        callback(null, false);
      }
    },
    ...options,
  });
  const presence = (room) => {
    const members = [...room.members.values()].map(memberProfile);
    const unique = [...new Map(members.map((m) => [m.id, m])).values()];
    io.to(room.id).emit("room:presence", unique);
  };
  const leave = (socket) => {
    const room = rooms.get(socket.data.roomId);
    if (!room) return;
    room.members.delete(socket.id);
    room.touched = Date.now();
    socket.to(room.id).emit("chat:typing", {
      id: socket.data.clientId,
      name: socket.data.name,
      active: false,
    });
    socket.leave(room.id);
    presence(room);
    socket.data.roomId = undefined;
  };
  const append = (room, message) => {
    room.messages.push(message);
    room.bytes += message.data?.length ?? 0;
    while (room.messages.length > 120 || room.bytes > MAX_ROOM_BYTES) {
      const removed = room.messages.shift();
      room.bytes -= removed?.data?.length ?? 0;
    }
    room.touched = Date.now();
    io.to(room.id).emit("chat:message", message);
  };
  io.on("connection", (socket) => {
    socket.on("room:host", (input, reply) => {
      const ack = typeof reply === "function" ? reply : () => {};
      const state = publicState(input?.state);
      if (
        !ROOM_RE.test(input?.roomId ?? "") ||
        !ROOM_RE.test(input?.hostKey ?? "") ||
        !state
      )
        return ack({ ok: false, error: "This table could not be opened." });
      let room = rooms.get(input.roomId);
      if (room && !sameSecret(room.hostKey, input.hostKey))
        return ack({ ok: false, error: "This table belongs to another host." });
      if (!room) {
        if (rooms.size >= 50)
          return ack({
            ok: false,
            error: "The house is full. Try again in a little while.",
          });
        room = {
          id: input.roomId,
          hostKey: input.hostKey,
          state,
          messages: [],
          members: new Map(),
          bytes: 0,
          touched: Date.now(),
        };
        rooms.set(room.id, room);
      }
      room.state = state;
      room.touched = Date.now();
      socket.data.hostRoom = room.id;
      io.to(room.id).emit("room:state", state);
      ack({ ok: true });
    });
    socket.on("room:join", (input, reply) => {
      const ack = typeof reply === "function" ? reply : () => {};
      const room = rooms.get(input?.roomId);
      const name = safeName(input?.name);
      if (room && socket.data.hostRoom !== room.id)
        return ack({
          ok: false,
          error: "Remote play requires a verified account. Choose Play online.",
        });
      if (!room || !ROOM_RE.test(input?.clientId ?? "") || !name)
        return ack({
          ok: false,
          error: "This room is not open yet. Ask the host to open their game.",
        });
      if (
        room.members.size >= 12 &&
        ![...room.members.values()].some((m) => m.clientId === input.clientId)
      )
        return ack({ ok: false, error: "This room already has 12 people." });
      leave(socket);
      socket.data.roomId = room.id;
      socket.data.clientId = input.clientId;
      socket.data.name = name;
      socket.join(room.id);
      const profile = safeProfile(input.profile);
      socket.data.profile = profile;
      room.members.set(socket.id, { clientId: input.clientId, name, profile });
      room.touched = Date.now();
      ack({
        ok: true,
        state: room.state,
        messages: room.messages,
        members: [
          ...new Map(
            [...room.members.values()].map((m) => [
              m.clientId,
              memberProfile(m),
            ]),
          ).values(),
        ],
      });
      presence(room);
    });
    socket.on("room:update", (input, reply) => {
      const room = rooms.get(socket.data.hostRoom);
      const state = publicState(input);
      if (!room || !state || socket.data.roomId !== room.id) return;
      room.state = state;
      room.touched = Date.now();
      socket.to(room.id).emit("room:state", state);
      if (typeof reply === "function") reply({ ok: true });
    });
    socket.on("chat:send", (input, reply) => {
      const ack = typeof reply === "function" ? reply : () => {};
      const room = rooms.get(socket.data.roomId);
      if (!room)
        return ack({
          ok: false,
          error: "Reconnect to the room before sending.",
        });
      if (!ROOM_RE.test(input?.id ?? ""))
        return ack({ ok: false, error: "That message could not be sent." });
      const duplicate = room.messages.find(
        (m) =>
          m.clientMessageId === input.id && m.authorId === socket.data.clientId,
      );
      if (duplicate) return ack({ ok: true, message: duplicate });
      if (Date.now() - (socket.data.lastMessage ?? 0) < 400)
        return ack({
          ok: false,
          error: "Give that last message a moment to land.",
        });
      const message = {
        id: randomUUID(),
        clientMessageId: input.id,
        authorId: socket.data.clientId,
        author: socket.data.name,
        authorAvatar: socket.data.profile?.avatar ?? 0,
        authorColor: socket.data.profile?.color ?? 0,
        time: Date.now(),
        round: room.state.round,
        type: input.type,
      };
      if (input.type === "text") {
        if (
          typeof input.text !== "string" ||
          !input.text.trim() ||
          input.text.length > 1000
        )
          return ack({
            ok: false,
            error: "Keep messages between 1 and 1,000 characters.",
          });
        message.text = input.text.trim();
      } else if (input.type === "voice") {
        if (
          !Buffer.isBuffer(input.data) ||
          !input.data.length ||
          input.data.length > MAX_VOICE ||
          !VOICE_TYPES.has(input.mime) ||
          typeof input.duration !== "number" ||
          input.duration <= 0 ||
          input.duration > 61
        )
          return ack({
            ok: false,
            error: "Voice notes can be up to 60 seconds and 2 MB.",
          });
        message.data = input.data;
        message.mime = input.mime;
        message.duration = input.duration;
      } else
        return ack({ ok: false, error: "That message type is not supported." });
      socket.data.lastMessage = Date.now();
      append(room, message);
      ack({ ok: true, message });
    });
    socket.on("chat:typing", (active) => {
      const room = rooms.get(socket.data.roomId);
      if (!room || typeof active !== "boolean") return;
      if (active && Date.now() - (socket.data.lastTyping ?? 0) < 700) return;
      socket.data.lastTyping = Date.now();
      socket.to(room.id).emit("chat:typing", {
        id: socket.data.clientId,
        name: socket.data.name,
        active,
      });
    });
    socket.on("disconnecting", () => leave(socket));
  });
  const cleanup = setInterval(() => {
    for (const [id, room] of rooms)
      if (
        Date.now() - room.touched >
        (room.members.size ? 4 * 60 * 60 * 1000 : 30 * 60 * 1000)
      ) {
        io.in(id).emit("room:expired");
        io.in(id).disconnectSockets();
        rooms.delete(id);
      }
  }, 60000);
  cleanup.unref();
  io.on("close", () => clearInterval(cleanup));
  return io;
}
