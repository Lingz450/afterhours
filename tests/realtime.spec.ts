import { test, expect } from "@playwright/test";
import { createServer, type Server as HttpServer } from "node:http";
import { randomUUID } from "node:crypto";
import { io as client, type Socket } from "socket.io-client";
import type { Server } from "socket.io";
import { attachRealtime } from "../server/realtime.mjs";

let http: HttpServer, io: Server, url: string;
let sockets: Socket[];
const state = {
  players: ["Ada", "Tobi"],
  game: "truth",
  heat: "chill",
  round: 1,
  rounds: 8,
  finished: false,
  prompt: null,
};
test.beforeEach(async () => {
  sockets = [];
  http = createServer();
  io = attachRealtime(http);
  await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
  const address = http.address();
  url = `http://127.0.0.1:${typeof address === "object" ? address!.port : 0}`;
});
test.afterEach(async () => {
  sockets.forEach((s) => s.disconnect());
  await new Promise<void>((resolve) => io.close(() => resolve()));
});
async function connect() {
  const socket = client(url, { transports: ["websocket"], forceNew: true });
  sockets.push(socket);
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return socket;
}
async function host(roomId = randomUUID()) {
  const socket = await connect(),
    hostKey = randomUUID(),
    clientId = randomUUID();
  expect(
    (
      await socket
        .timeout(3000)
        .emitWithAck("room:host", { roomId, hostKey, state })
    ).ok,
  ).toBe(true);
  expect(
    (
      await socket
        .timeout(3000)
        .emitWithAck("room:join", { roomId, name: "Ada", clientId })
    ).ok,
  ).toBe(true);
  return { socket, roomId, hostKey, clientId };
}
async function join(roomId: string, name = "Tobi") {
  const socket = await connect();
  const reply = await socket
    .timeout(3000)
    .emitWithAck("room:join", { roomId, name, clientId: randomUUID() });
  expect(reply.ok).toBe(true);
  return { socket, reply };
}

test("messages reach a second client and cannot leak into a different room", async () => {
  const a = await host(),
    b = await join(a.roomId),
    other = await host();
  const received = new Promise<any>((resolve) =>
    b.socket.once("chat:message", resolve),
  );
  let leaked = false;
  other.socket.on("chat:message", () => {
    leaked = true;
  });
  const ack = await a.socket.timeout(3000).emitWithAck("chat:send", {
    id: randomUUID(),
    type: "text",
    text: "That answer needs a follow-up.",
  });
  expect(ack.ok).toBe(true);
  expect((await received).text).toBe("That answer needs a follow-up.");
  expect(leaked).toBe(false);
});

test("binary voice notes arrive, replay for new guests, and deduplicate retries", async () => {
  const a = await host(),
    b = await join(a.roomId),
    id = randomUUID();
  const note = {
    id,
    type: "voice",
    data: Buffer.from([1, 2, 3, 4]),
    mime: "audio/webm;codecs=opus",
    duration: 1.2,
  };
  const received = new Promise<any>((resolve) =>
    b.socket.once("chat:message", resolve),
  );
  const ack = await a.socket.timeout(3000).emitWithAck("chat:send", note);
  expect(ack.ok).toBe(true);
  expect(Buffer.from((await received).data)).toEqual(note.data);
  const retry = await a.socket.timeout(3000).emitWithAck("chat:send", note);
  expect(retry.message.id).toBe(ack.message.id);
  const later = await join(a.roomId, "Sam");
  expect(later.reply.messages).toHaveLength(1);
  expect(later.reply.messages[0].type).toBe("voice");
});

test("guests see public card updates but cannot take over the table", async () => {
  const a = await host(),
    b = await join(a.roomId);
  expect(
    (
      await b.socket.timeout(3000).emitWithAck("room:host", {
        roomId: a.roomId,
        hostKey: randomUUID(),
        state,
      })
    ).ok,
  ).toBe(false);
  const changed = new Promise<any>((resolve) =>
    b.socket.once("room:state", resolve),
  );
  a.socket.emit("room:update", {
    ...state,
    round: 2,
    prompt: { kind: "truth", text: "A test card." },
  });
  expect((await changed).round).toBe(2);
  b.socket.emit("room:update", { ...state, round: 8 });
  const later = await join(a.roomId, "Sam");
  expect(later.reply.state.round).toBe(2);
});

test("invalid payloads are rejected without broadcasting", async () => {
  const a = await host();
  const blank = await a.socket
    .timeout(3000)
    .emitWithAck("chat:send", { id: randomUUID(), type: "text", text: "   " });
  expect(blank.ok).toBe(false);
  const badAudio = await a.socket.timeout(3000).emitWithAck("chat:send", {
    id: randomUUID(),
    type: "voice",
    data: Buffer.from([1]),
    mime: "text/html",
    duration: 2,
  });
  expect(badAudio.ok).toBe(false);
  const missing = await connect();
  const badRoom = await missing.timeout(3000).emitWithAck("room:join", {
    roomId: randomUUID(),
    clientId: randomUUID(),
    name: "Sam",
  });
  expect(badRoom.ok).toBe(false);
});
