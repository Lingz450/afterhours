import { test, expect } from "@playwright/test";
import {
  AWAY_FOR_A_WHILE,
  classifyProblem,
  connectionNotice,
  isFatal,
  presenceNotice,
  retryDelay,
  type NoticeInput,
  type PresenceInput,
} from "../src/lib/room-status";
import { onlineError } from "../server/account-auth.mjs";

const fail = (over: Record<string, unknown>) =>
  Object.assign(new Error("x"), over);

test.describe("classifying what went wrong", () => {
  test("no signal is told apart from a server problem", () => {
    expect(classifyProblem(fail({ network: true })).kind).toBe("network");
    expect(classifyProblem(fail({ network: true, timeout: true })).kind).toBe(
      "network",
    );
    expect(classifyProblem(fail({ status: 503 })).kind).toBe("server");
    expect(classifyProblem(new Error("boom")).kind).toBe("server");
  });
  test("the server's codes say not seated, closed, expired, full, invite and reload", () => {
    const kind = (code: string, status = 403) =>
      classifyProblem(fail({ code, status })).kind;
    expect(kind("not_member")).toBe("not_member");
    expect(kind("room_closed", 404)).toBe("closed");
    expect(kind("room_expired", 404)).toBe("expired");
    expect(kind("room_full", 409)).toBe("full");
    expect(kind("invite_required")).toBe("invite");
    expect(kind("room_unavailable", 404)).toBe("unavailable");
    expect(kind("reload_needed", 409)).toBe("reload");
    expect(kind("signin_needed", 401)).toBe("signin");
  });
  test("an older server that sends words only is still understood", () => {
    expect(
      classifyProblem(
        fail({ status: 403, message: "You are not a member of this room." }),
      ).kind,
    ).toBe("not_member");
    expect(
      classifyProblem(
        fail({ status: 404, message: "This room has closed. Ask your friend." }),
      ).kind,
    ).toBe("closed");
  });
  test("a sentence the server wrote for one action is kept, not hidden", () => {
    const p = classifyProblem(
      fail({ status: 403, message: "Only the host can start the game." }),
    );
    expect(p.kind).toBe("other");
    expect(p.message).toBe("Only the host can start the game.");
  });
  test("the server errors carry codes the client understands", () => {
    const e = onlineError("The host closed this room.", 404, "room_closed");
    expect(classifyProblem(e).kind).toBe("closed");
    expect(onlineError("plain", 400)).not.toHaveProperty("code");
  });
  test("only problems that fix themselves keep being retried", () => {
    for (const kind of ["network", "server", "other"] as const)
      expect(isFatal(kind)).toBe(false);
    for (const kind of [
      "not_member",
      "closed",
      "expired",
      "full",
      "invite",
      "unavailable",
      "reload",
      "signin",
    ] as const)
      expect(isFatal(kind)).toBe(true);
  });
});

test("retries start quick, slow down, and never wait more than ~15 seconds", () => {
  expect(retryDelay(0, false)).toBe(1400);
  expect(retryDelay(0, true)).toBe(5000);
  const waits = [1, 2, 3, 4, 5, 6, 12].map((n) => retryDelay(n, false, 0.5));
  expect(waits[0]).toBeLessThan(waits[1]);
  expect(waits[1]).toBeLessThan(waits[2]);
  for (const w of waits) expect(w).toBeLessThanOrEqual(17250);
  expect(waits.at(-1)).toBeGreaterThanOrEqual(12750);
});

const calm: NoticeInput = {
  browserOnline: true,
  problem: null,
  hasInvite: true,
};
const noticeFor = (kind: string, over: Partial<NoticeInput> = {}) =>
  connectionNotice({
    ...calm,
    ...over,
    problem: { kind: kind as never, message: "" },
  });

test.describe("messages about your own connection and seat", () => {
  test("nothing to say when all is well", () => {
    expect(connectionNotice(calm)).toBeNull();
  });
  test("offline explains itself first, and mends itself", () => {
    const n = connectionNotice({ ...calm, browserOnline: false })!;
    expect(n.title).toBe("You’re offline.");
    expect(n.detail).toBe("We’ll reconnect when your connection is back.");
    expect(n.action).toBeUndefined();
    // Even if a server problem is also known, being offline is the cause.
    expect(
      connectionNotice({
        browserOnline: false,
        hasInvite: true,
        problem: { kind: "server", message: "" },
      })!.id,
    ).toBe("offline");
  });
  test("server trouble says it is trying again", () => {
    const n = noticeFor("server")!;
    expect(n.title).toBe("We can’t reach Afterhours right now.");
    expect(n.detail).toBe("Trying again…");
    expect(n.tone).toBe("info");
  });
  test("a weak connection is described as such, not as an error", () => {
    expect(noticeFor("network")!.title).toMatch(/trouble reaching/);
  });
  test("no longer seated: with the link you can sit again, without it you find players", () => {
    const withLink = noticeFor("not_member")!;
    expect(withLink.title).toBe("You’re no longer at this table.");
    expect(withLink.action).toEqual({ kind: "rejoin", label: "Take a seat again" });
    const without = noticeFor("not_member", { hasInvite: false })!;
    expect(without.action?.kind).toBe("find");
    expect(without.detail).toMatch(/invite link/);
  });
  test("closed and expired offer a new room", () => {
    expect(noticeFor("closed")!.title).toBe("The host closed this room.");
    expect(noticeFor("closed", { isHost: true })!.title).toBe("This room is closed.");
    expect(noticeFor("closed")!.action?.kind).toBe("newRoom");
    expect(noticeFor("expired")!.title).toBe("This room has expired.");
    expect(noticeFor("expired")!.action?.kind).toBe("newRoom");
  });
  test("a stale site and an ended sign-in both offer a reload", () => {
    expect(noticeFor("reload")!.action?.kind).toBe("reload");
    expect(noticeFor("signin")!.action?.kind).toBe("reload");
  });
  test("every message is short, warm, and free of raw errors", () => {
    const kinds = [
      "network",
      "server",
      "signin",
      "not_member",
      "invite",
      "full",
      "closed",
      "expired",
      "unavailable",
      "reload",
    ];
    for (const kind of kinds)
      for (const hasInvite of [true, false]) {
        const n = noticeFor(kind, { hasInvite })!;
        const text = `${n.title} ${n.detail ?? ""}`;
        expect(text, kind).not.toMatch(
          /\b(error|failed|invalid|exception|http|4\d\d|5\d\d|forbidden|unauthori[sz]ed|undefined|null)\b/i,
        );
        expect(text.length, kind).toBeLessThan(150);
        expect(n.action, kind).toBeTruthy();
        expect(n.title.endsWith("."), kind).toBe(true);
      }
  });
});

const ada = { id: "ada", name: "Ada", online: true };
const maya = { id: "maya", name: "Maya", online: true };
const base: PresenceInput = {
  you: "maya",
  hostId: "maya",
  members: [maya, ada],
  departed: [],
  round: 3,
};

test.describe("who is away and who has left", () => {
  test("nothing to say when everyone is here", () => {
    expect(presenceNotice(base)).toBeNull();
  });
  test("away: calm, and the game waits", () => {
    const n = presenceNotice({
      ...base,
      members: [maya, { ...ada, online: false }],
    })!;
    expect(n.id).toBe("away");
    expect(n.title).toBe("Ada is away.");
    expect(n.detail).toBe("They may have lost signal, so the game waits for them.");
    expect(n.chip).toBe("Ada is away");
    expect(n.canPass).toBe(false);
  });
  test("several people away read naturally", () => {
    const n = presenceNotice({
      ...base,
      members: [
        maya,
        { ...ada, online: false },
        { id: "tayo", name: "Tayo", online: false },
        { id: "bea", name: "Bea", online: false },
      ],
    })!;
    expect(n.title).toBe("Ada, Tayo and Bea are away.");
  });
  test("after a while the host may pass the round; a guest may not", () => {
    const away = [maya, { ...ada, online: false }];
    expect(presenceNotice({ ...base, members: away, longAway: ["ada"] })!.canPass).toBe(true);
    expect(
      presenceNotice({ ...base, members: away, longAway: ["ada"], you: "ada", hostId: "maya" })
        ?.canPass ?? false,
    ).toBe(false);
    expect(AWAY_FOR_A_WHILE).toBeGreaterThanOrEqual(30000);
  });
  test("someone who gave up their seat has left", () => {
    const n = presenceNotice({
      ...base,
      members: [maya],
      departed: [{ id: "ada", name: "Ada", round: 3, wasHost: false }],
    })!;
    expect(n.id).toBe("left");
    expect(n.title).toBe("Ada left the room.");
    expect(n.canPass).toBe(false);
  });
  test("a player who left a two-player table (seat kept) has left, not lost signal", () => {
    const n = presenceNotice({
      ...base,
      members: [maya, { ...ada, online: false, left: true }],
    })!;
    expect(n.id).toBe("left");
    expect(n.title).toBe("Ada left the room.");
    expect(n.detail).toMatch(/wait here|head home/);
  });
  test("an old goodbye fades once the round moves on, and ends if they return", () => {
    const gone = [{ id: "ada", name: "Ada", round: 2, wasHost: false }];
    expect(presenceNotice({ ...base, members: [maya], departed: gone, round: 3 })).toBeNull();
    expect(
      presenceNotice({ ...base, members: [maya, ada], departed: [{ ...gone[0], round: 3 }] }),
    ).toBeNull();
  });
  test("the host leaving a bigger table is said, and the new host is told", () => {
    const n = presenceNotice({
      ...base,
      you: "ada",
      hostId: "ada",
      members: [ada, { id: "tayo", name: "Tayo", online: true }],
      departed: [{ id: "maya", name: "Maya", round: 3, wasHost: true }],
    })!;
    expect(n.title).toBe("Maya left the room.");
    expect(n.detail).toBe("You’re hosting now.");
  });
});
