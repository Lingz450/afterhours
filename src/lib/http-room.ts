import type { ChatMessage, RoomReply } from "./room-types";

type Listener = (...args: any[]) => void;
type Snapshot = RoomReply & { typing?: { id: string; name: string }[] };
// Same event surface as the local socket transport. Production uses short,
// recoverable requests so every serverless instance sees the same room.
export class HttpRoom {
  connected = false;
  private listeners = new Map<string, Listener[]>();
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = false;
  private joined = false;
  private roomId = "";
  private clientId = "";
  private memberKey: string;
  private hostKey?: string;
  private seen = new Set<string>();
  private audio = new Map<string, ArrayBuffer>();
  private typing = new Map<string, { id: string; name: string }>();
  private failures = 0;
  private lastTyping = 0;
  constructor() {
    this.memberKey =
      sessionStorage.getItem("afterhours:room-secret") ?? crypto.randomUUID();
    sessionStorage.setItem("afterhours:room-secret", this.memberKey);
    queueMicrotask(() => {
      if (!this.stopped) {
        this.connected = true;
        this.fire("connect");
      }
    });
  }
  on(event: string, fn: Listener) {
    this.listeners.set(event, [...(this.listeners.get(event) ?? []), fn]);
    return this;
  }
  private fire(event: string, ...args: unknown[]) {
    if (!this.stopped)
      for (const fn of this.listeners.get(event) ?? []) fn(...args);
  }
  timeout(_milliseconds: number) {
    return this;
  }
  private async request(action: string, input?: unknown) {
    const response = await fetch("/api/room", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        input,
        roomId: this.roomId,
        clientId: this.clientId,
        memberKey: this.memberKey,
        ...(["update", "join"].includes(action)
          ? { hostKey: this.hostKey }
          : {}),
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (action === "audio" && response.ok) return response.arrayBuffer();
    return response.json();
  }
  private async hydrate(message: ChatMessage): Promise<ChatMessage> {
    if (message.type !== "voice") return message;
    if (!this.audio.has(message.id)) {
      const data = await this.request("audio", { id: message.id });
      if (data instanceof ArrayBuffer) this.audio.set(message.id, data);
    }
    return { ...message, data: this.audio.get(message.id) };
  }
  private snapshot(reply: Snapshot) {
    this.fire("room:state", reply.state);
    this.fire("room:presence", reply.members ?? []);
    const next = new Map((reply.typing ?? []).map((p) => [p.id, p]));
    for (const p of this.typing.values())
      if (!next.has(p.id)) this.fire("chat:typing", { ...p, active: false });
    for (const p of next.values())
      this.fire("chat:typing", { ...p, active: true });
    this.typing = next;
  }
  private schedule(delay = 1600) {
    clearTimeout(this.timer);
    if (!this.stopped && this.joined)
      this.timer = setTimeout(() => void this.poll(), delay);
  }
  private async poll() {
    try {
      const reply: Snapshot = await this.request("poll");
      if (this.stopped) return;
      if (!reply.ok) throw new Error(reply.error);
      if (this.failures) {
        this.failures = 0;
        this.connected = true;
        this.fire("connect");
        return;
      }
      this.snapshot(reply);
      const ids = new Set((reply.messages ?? []).map((m) => m.id));
      for (const id of this.audio.keys())
        if (!ids.has(id)) this.audio.delete(id);
      for (const m of reply.messages ?? [])
        if (!this.seen.has(m.id)) {
          const hydrated = await this.hydrate(m);
          this.seen.add(m.id);
          this.fire("chat:message", hydrated);
        }
    } catch {
      if (!this.stopped) {
        this.failures++;
        this.connected = false;
        this.fire("disconnect");
      }
    } finally {
      this.schedule(this.failures ? 4500 : document.hidden ? 5000 : 1600);
    }
  }
  emit(event: string, input: any, callback?: Listener) {
    void this.perform(event, input, callback);
    return this;
  }
  private async perform(event: string, input: any, callback?: Listener) {
    const action = (
      {
        "room:host": "host",
        "room:join": "join",
        "room:update": "update",
        "chat:send": "send",
        "chat:typing": "typing",
      } as Record<string, string>
    )[event];
    if (!action) return;
    if (action === "typing" && input === true) {
      if (Date.now() - this.lastTyping < 1000) return;
      this.lastTyping = Date.now();
    }
    try {
      if (action === "host") {
        this.roomId = input.roomId;
        this.hostKey = input.hostKey;
      }
      if (action === "join") {
        this.roomId = input.roomId;
        this.clientId = input.clientId;
      }
      let payload = input;
      if (action === "send" && input.type === "voice") {
        let binary = "";
        const bytes = new Uint8Array(input.data);
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        payload = { ...input, data: btoa(binary) };
      }
      const reply: Snapshot = await this.request(action, payload);
      if (this.stopped) return;
      if (action === "join" && reply.ok) {
        this.joined = true;
        this.seen.clear();
        const messages = [];
        for (const m of reply.messages ?? []) {
          messages.push(await this.hydrate(m));
          this.seen.add(m.id);
        }
        reply.messages = messages;
        this.snapshot(reply);
        this.schedule();
      }
      if (action === "send" && reply.message) {
        if (input.type === "voice")
          this.audio.set(reply.message.id, input.data);
        reply.message = await this.hydrate(reply.message);
        this.seen.add(reply.message.id);
      }
      callback?.(null, reply);
    } catch (error) {
      if (!this.stopped) callback?.(error, { ok: false });
    }
  }
  disconnect() {
    this.stopped = true;
    this.connected = false;
    clearTimeout(this.timer);
    if (this.joined) void this.request("leave").catch(() => {});
    this.audio.clear();
    this.listeners.clear();
  }
}
