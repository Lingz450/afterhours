import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("durable rooms isolate identities, deduplicate sends, deliver voice, and protect host changes", async ({ request }) => {
  test.skip((await request.get("/api/health")).status() !== 200, "Neon not configured");
  const roomId = randomUUID(), hostKey = randomUUID(), clientId = randomUUID(), memberKey = randomUUID();
  const state = { players: ["QA Host", "QA Guest"], game: "truth", heat: "afterdark", round: 1, rounds: 8, finished: false, prompt: null };
  const call = (action: string, input?: unknown, extra = {}) => request.post("/api/room", { data: { action, roomId, clientId, memberKey, input, ...extra } });
  expect((await call("host", { hostKey, state })).status()).toBe(200);
  expect((await call("join", { name: "QA Host" })).status()).toBe(200);
  expect((await call("poll", undefined, { memberKey: randomUUID() })).status()).toBe(403);
  expect((await call("update", { ...state, round: 2 }, { hostKey: randomUUID() })).status()).toBe(403);
  const message = { id: randomUUID(), type: "text", text: "QA room isolation check" };
  const [a, b] = await Promise.all([call("send", message), call("send", message)]);
  expect((await a.json()).message.id).toBe((await b.json()).message.id);
  await new Promise((resolve) => setTimeout(resolve, 450));
  const voice = await (await call("send", { id: randomUUID(), type: "voice", data: Buffer.from("QA audio payload").toString("base64"), mime: "audio/webm", duration: 1 })).json();
  expect(voice.ok).toBe(true);
  expect(Buffer.from(await (await call("audio", { id: voice.message.id })).body()).toString()).toBe("QA audio payload");
  const snapshot = await (await call("poll")).json();
  expect(snapshot.messages).toHaveLength(2);
  expect(snapshot.messages.every((m: { data?: unknown }) => !m.data)).toBe(true);
  expect((await call("audio", { id: voice.message.id }, { roomId: randomUUID() })).status()).toBe(404);
  expect((await call("update", { ...state, round: 2 }, { hostKey })).status()).toBe(200);
  expect((await (await call("poll")).json()).state.round).toBe(2);
});
