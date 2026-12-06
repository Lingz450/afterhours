import { test, expect } from "@playwright/test";
import { attachCompanionApi } from "../server/companion/api.mjs";

const hostId = "00000000-0000-4000-8000-000000000001",
  guestId = "00000000-0000-4000-8000-000000000002",
  outsideId = "00000000-0000-4000-8000-000000000003",
  roomId = "00000000-0000-4000-8000-000000000009",
  aiId = "ae000000-0000-4000-8000-000000000001",
  memoryId = "00000000-0000-4000-8000-000000000008";
const host = {
  id: hostId,
  auth_user_id: "host-auth",
  adult_confirmed_at: "2026-12-05",
  display_name: "Maya",
};
const guest = {
  ...host,
  id: guestId,
  auth_user_id: "guest-auth",
  display_name: "Sam",
};
const members = [
  { id: hostId, name: "Maya", seat: 0 },
  { id: guestId, name: "Sam", seat: 1 },
  { id: aiId, name: "Mara", seat: 2, isCompanion: true, companionKey: "mara" },
];
function fixture(profile: any = guest, seated = members) {
  const routes = new Map<string, any>(),
    writes: any[] = [],
    calls: any[] = [];
  const room = {
    id: roomId,
    status: "playing",
    host_profile_id: hostId,
    round_number: 3,
    extras: { companion: { key: "mara", profileId: aiId, status: "idle" } },
    expires_at: new Date(Date.now() + 3600000),
  };
  const relationship = {
    profile_id: profile.id,
    companion_key: "mara",
    memory_generation: 0,
    memory_enabled: true,
    share_memories: false,
  };
  const stored = [
    {
      id: memoryId,
      profile_id: outsideId,
      companion_key: "mara",
      content: "Another person's private memory",
    },
    {
      id: "mine",
      profile_id: profile.id,
      companion_key: "mara",
      content: "My preference",
    },
  ];
  const client = {
    release: () => calls.push("released"),
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      if (sql.includes("FROM afterhours.profiles WHERE auth_user_id"))
        return { rows: [profile] };
      if (sql.includes("information_schema.columns"))
        return { rows: [{ exists: 1 }] };
      if (sql.startsWith("SELECT * FROM afterhours.online_rooms"))
        return { rows: [room] };
      if (sql.startsWith("SELECT p.* FROM afterhours.profiles"))
        return {
          rows: args[0].map((id: string) =>
            id === aiId
              ? {
                  id,
                  auth_user_id: null,
                  is_companion: true,
                  companion_key: "mara",
                  adult_confirmed_at: new Date(),
                  preferences: { ceiling: "afterdark" },
                }
              : {
                  ...(id === hostId ? host : guest),
                  preferences: { ceiling: "afterdark" },
                },
          ),
        };
      if (sql.startsWith("SELECT max(seat)")) return { rows: [{ seat: 7 }] };
      if (sql.startsWith("SELECT * FROM afterhours.companion_relationships"))
        return { rows: [relationship] };
      if (
        sql.startsWith(
          "UPDATE afterhours.companion_relationships SET memory_generation",
        )
      ) {
        relationship.memory_generation++;
        return { rows: [relationship] };
      }
      if (sql.includes("SELECT id,kind,content"))
        return {
          rows: stored.filter(
            (m) => m.profile_id === args[0] && m.companion_key === args[1],
          ),
        };
      if (sql.startsWith("DELETE FROM afterhours.companion_memories")) {
        for (let i = stored.length - 1; i >= 0; i--)
          if (
            stored[i].profile_id === args[0] &&
            stored[i].companion_key === args[1] &&
            (!args[2] || stored[i].id === args[2])
          )
            stored.splice(i, 1);
        return { rows: [] };
      }
      return { rows: [] };
    },
  };
  attachCompanionApi(
    {
      get: (path: string, fn: any) => routes.set("GET " + path, fn),
      post: (path: string, fn: any) => routes.set("POST " + path, fn),
    },
    { connect: async () => client },
    {
      authenticate: async () => ({
        id: profile.auth_user_id,
        email: "member@example.invalid",
      }),
      membersFor: async () => seated,
      snapshot: async (_c: any, r: any, viewerId: string) => ({
        ...r,
        you: viewerId,
        members: seated,
      }),
      hooks: {
        queueRoomWork: async () => calls.push("queued"),
        removeCompanion: async () => calls.push("departed"),
      },
    },
  );
  const request = async (
    method: string,
    path: string,
    body: any = {},
    query: any = {},
    config: { enabled?: boolean; mocked?: boolean } = {},
  ) => {
    const output: any = { status: 200 };
    const res = {
      status: (code: number) => {
        output.status = code;
        return res;
      },
      json: (value: any) => {
        output.body = value;
      },
    };
    const old = {
      enabled: process.env.AFTERHOURS_COMPANIONS_ENABLED,
      mock: process.env.AFTERHOURS_COMPANION_MOCK,
      reviewers: process.env.AFTERHOURS_REVIEWERS,
      apiKey: process.env.ANTHROPIC_API_KEY,
    };
    process.env.AFTERHOURS_COMPANIONS_ENABLED =
      config.enabled === false ? "false" : "true";
    process.env.AFTERHOURS_COMPANION_MOCK =
      config.mocked === false ? "false" : "true";
    if (config.mocked === false) delete process.env.ANTHROPIC_API_KEY;
    process.env.AFTERHOURS_REVIEWERS = "owner@example.invalid";
    try {
      await routes.get(method + " " + path)({ method, path, body, query }, res);
    } finally {
      for (const [key, value] of Object.entries({
        AFTERHOURS_COMPANIONS_ENABLED: old.enabled,
        AFTERHOURS_COMPANION_MOCK: old.mock,
        AFTERHOURS_REVIEWERS: old.reviewers,
        ANTHROPIC_API_KEY: old.apiKey,
      }))
        if (value === undefined) delete process.env[key];
        else process.env[key] = value;
    }
    return output;
  };
  return { request, writes, calls, room, stored };
}

test("seated guests cannot add or remove AI players", async () => {
  for (const action of ["add", "remove"]) {
    const f = fixture();
    const result = await f.request("POST", "/api/online/companions", {
      action,
      roomId,
      companionKey: "mara",
      profileId: hostId,
    });
    expect(result.status).toBe(403);
    expect(result.body.error).toContain("Only the host");
    expect(f.calls).not.toContain("departed");
    expect(f.calls).not.toContain("queued");
    expect(
      f.writes.some((w) => w.sql.startsWith("UPDATE afterhours.online_rooms")),
    ).toBe(false);
  }
});

test("an outsider cannot request removal or inspect a known room", async () => {
  const f = fixture({ ...guest, id: outsideId });
  const result = await f.request("POST", "/api/online/companions", {
    action: "request-remove",
    roomId,
  });
  expect(result.status).toBe(403);
  expect(result.body.room).toBeUndefined();
  expect(f.calls).not.toContain("queued");
});

test("any seated human can request removal without taking host controls", async () => {
  const f = fixture();
  const result = await f.request("POST", "/api/online/companions", {
    action: "request-remove",
    roomId,
  });
  expect(result.status).toBe(200);
  expect(result.body.room.companion).toBeUndefined();
  expect(result.body.room.extras.companion.removeRequested).toBe(true);
  expect(f.calls).toContain("queued");
  expect(f.calls).not.toContain("departed");
  expect(result.body.room.status).toBe("playing");
  expect(result.body.room.round_number).toBe(3);
});

test("a host can remove the AI seat through the group removal hook", async () => {
  const f = fixture(host);
  const result = await f.request("POST", "/api/online/companions", {
    action: "remove",
    roomId,
  });
  expect(result.status).toBe(200);
  expect(f.calls).toContain("departed");
});

test("memory reads ignore a client supplied owner and return only the authenticated account", async () => {
  const f = fixture();
  const result = await f.request(
    "GET",
    "/api/online/companion-memory",
    {},
    { companionKey: "mara", profileId: outsideId },
  );
  expect(result.status).toBe(200);
  expect(result.body.memories.map((m: any) => m.content)).toEqual([
    "My preference",
  ]);
  expect(JSON.stringify(result.body)).not.toContain("Another person's");
});

test("another person's memory ID cannot delete their data", async () => {
  const f = fixture();
  const result = await f.request("POST", "/api/online/companion-memory", {
    action: "delete",
    companionKey: "mara",
    memoryId,
    profileId: outsideId,
  });
  expect(result.status).toBe(404);
  expect(f.stored.find((m) => m.id === memoryId)?.content).toBe(
    "Another person's private memory",
  );
  expect(f.stored.some((m) => m.id === "mine")).toBe(true);
});

test("ordinary accounts cannot read owner usage, including by submitting an owner email", async () => {
  const f = fixture();
  const result = await f.request(
    "GET",
    "/api/online/companion-usage",
    {},
    { email: "owner@example.invalid" },
  );
  expect(result.status).toBe(403);
  expect(result.body.totals).toBeUndefined();
  expect(
    f.writes.some((w) => w.sql.includes("FROM afterhours.companion_usage")),
  ).toBe(false);
});

test("an account without completed adult profile cannot use companion endpoints", async () => {
  const f = fixture({ ...guest, adult_confirmed_at: null });
  const result = await f.request("GET", "/api/online/companions");
  expect(result.status).toBe(403);
  expect(result.body.personas).toBeUndefined();
  expect(f.writes.some((w) => w.sql.includes("companion_relationships"))).toBe(
    false,
  );
});

test("host adding AI respects inactive reserved seats, next-round eligibility and each person's memory consent", async () => {
  const f = fixture(
    host,
    members.filter((m) => !m.isCompanion),
  );
  const result = await f.request("POST", "/api/online/companions", {
    action: "add",
    roomId,
    companionKey: "mara",
    memoryEnabled: true,
  });
  expect(result.status).toBe(200);
  const seat = f.writes.find((w) =>
    w.sql.startsWith("INSERT INTO afterhours.online_members"),
  );
  expect(seat.args).toEqual([roomId, aiId, 8, 3]);
  const relationships = f.writes.filter((w) =>
    w.sql.startsWith("INSERT INTO afterhours.companion_relationships"),
  );
  expect(
    relationships.some((w) => w.args[0] === hostId && w.args[2] === true),
  ).toBe(true);
  expect(
    relationships
      .filter((w) => w.args[0] === guestId)
      .every((w) => w.args[2] === false),
  ).toBe(true);
  expect(f.calls).toContain("queued");
});

test("rollback and a missing provider key preserve removal controls but block adding AI seats", async () => {
  for (const config of [{ enabled: false }, { mocked: false }]) {
    const hostFixture = fixture(host);
    const removed = await hostFixture.request(
      "POST",
      "/api/online/companions",
      { action: "remove", roomId },
      {},
      config,
    );
    expect(removed.status).toBe(200);
    expect(hostFixture.calls).toContain("departed");
    const guestFixture = fixture(guest);
    const requested = await guestFixture.request(
      "POST",
      "/api/online/companions",
      { action: "request-remove", roomId },
      {},
      config,
    );
    expect(requested.status).toBe(200);
    expect(requested.body.room.extras.companion.removeRequested).toBe(true);
    for (const action of ["create", "add"]) {
      const adding = fixture(host);
      expect(
        (
          await adding.request(
            "POST",
            "/api/online/companions",
            { action, roomId, companionKey: "mara" },
            {},
            config,
          )
        ).status,
      ).toBe(503);
      expect(adding.calls).not.toContain("queued");
      expect(adding.calls).not.toContain("departed");
    }
    const unauthorized = fixture(guest);
    expect(
      (
        await unauthorized.request(
          "POST",
          "/api/online/companions",
          { action: "remove", roomId },
          {},
          config,
        )
      ).status,
    ).toBe(403);
  }
});
