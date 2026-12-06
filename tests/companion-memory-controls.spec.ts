import { test, expect } from "@playwright/test";
import {
  setMemorySettings,
  retrieveMemories,
  saveExtractedMemories,
  forgetMemories,
} from "../server/companion/memory.mjs";
import { attachDiscoveryApi } from "../server/discovery-api.mjs";
const humanId = "00000000-0000-4000-8000-000000000001",
  aiId = "ae000000-0000-4000-8000-000000000001";
test("switching off cross-companion sharing invalidates all owner jobs while retaining own memories", async () => {
  const rel = {
    profile_id: humanId,
    companion_key: "mara",
    memory_enabled: true,
    share_memories: true,
    memory_generation: 4,
  };
  const memory = { id: "m", content: "Likes quiet weekends", generation: 4 };
  const jobs = [
    { profile: humanId, key: "mara", status: "prepared" },
    { profile: humanId, key: "noa", status: "processing" },
    { profile: "someone-else", key: "mara", status: "prepared" },
  ];
  const client = {
    query: async (sql: string, args: any[] = []) => {
      if (sql.startsWith("SELECT * FROM afterhours.companion_relationships"))
        return { rows: [{ ...rel }] };
      if (
        sql.startsWith(
          "UPDATE afterhours.companion_relationships SET memory_enabled",
        )
      ) {
        rel.memory_enabled = args[2];
        rel.share_memories = args[3];
        rel.memory_generation++;
        return { rows: [{ memory_generation: rel.memory_generation }] };
      }
      if (sql.startsWith("UPDATE afterhours.companion_memories"))
        memory.generation = args[2];
      if (sql.startsWith("UPDATE afterhours.companion_actions"))
        for (const job of jobs)
          if (job.profile === args[0]) job.status = "cancelled";
      if (sql.includes("SELECT id,kind,content")) return { rows: [memory] };
      return { rows: [] };
    },
  };
  const result = await setMemorySettings(client, humanId, "mara", {
    memoryEnabled: true,
    shareAcrossCompanions: false,
  });
  expect(result.generation).toBe(5);
  expect(result.shareAcrossCompanions).toBe(false);
  expect(result.memories).toEqual([{ ...memory, generation: 5 }]);
  expect(jobs.map((j) => j.status)).toEqual([
    "cancelled",
    "cancelled",
    "prepared",
  ]);
});

test("unblocking a companion clears only that owner's block and invalidates stale work", async () => {
  const routes = new Map<string, any>(),
    writes: any[] = [];
  const c = {
    release: () => {},
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      if (sql.includes("FROM afterhours.profiles WHERE auth_user_id"))
        return { rows: [{ id: humanId, adult_confirmed_at: new Date() }] };
      if (sql.startsWith("SELECT * FROM afterhours.profiles WHERE id"))
        return {
          rows: [
            {
              id: aiId,
              is_companion: true,
              auth_user_id: null,
              companion_key: "mara",
            },
          ],
        };
      if (
        sql.startsWith(
          "UPDATE afterhours.companion_relationships SET blocked_at",
        )
      )
        return { rows: [{ memory_generation: 7 }] };
      return { rows: [] };
    },
  };
  attachDiscoveryApi(
    { get: () => {}, post: (path: string, fn: any) => routes.set(path, fn) },
    { connect: async () => c },
    { authenticate: async () => ({ id: "human-auth" }) },
  );
  const output: any = {};
  const res = {
    status: (code: number) => {
      output.status = code;
      return res;
    },
    json: (value: any) => {
      output.body = value;
    },
  };
  const old = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    await routes.get("/api/online/discovery")(
      { method: "POST", body: { action: "unblock", playerId: aiId } },
      res,
    );
  } finally {
    if (old !== undefined) process.env.RESEND_API_KEY = old;
  }
  expect(output.body.ok).toBe(true);
  const update = writes.find((w) =>
    w.sql.startsWith(
      "UPDATE afterhours.companion_relationships SET blocked_at",
    ),
  );
  expect(update.sql).toContain("memory_generation=memory_generation+1");
  expect(update.args).toEqual([humanId, "mara"]);
  expect(
    writes.find((w) => w.sql.startsWith("UPDATE afterhours.companion_memories"))
      .args,
  ).toEqual([humanId, "mara", 7]);
  expect(
    writes.find((w) => w.sql.startsWith("UPDATE afterhours.companion_actions"))
      .args,
  ).toEqual([humanId]);
  expect(
    writes.some(
      (w) =>
        w.sql.includes("UPDATE neon_auth") ||
        w.sql.includes("UPDATE afterhours.profiles SET review_hold"),
    ),
  ).toBe(false);
});

function memoryFixture() {
  const rel = {
    profile_id: humanId,
    companion_key: "mara",
    memory_enabled: true,
    share_memories: false,
    memory_generation: 4,
    memory_since: new Date(0),
  };
  const memories: any[] = [
    {
      id: "retained",
      kind: "preference",
      content: "Likes quiet weekends",
      importance: 3,
      generation: 4,
      created_at: new Date(),
    },
  ];
  const jobs = [
    { owner: humanId, status: "prepared" },
    { owner: "other-person", status: "prepared" },
  ];
  const writes: string[] = [];
  const c = {
    query: async (sql: string, args: any[] = []) => {
      writes.push(sql);
      if (sql.startsWith("SELECT * FROM afterhours.companion_relationships"))
        return { rows: [{ ...rel }] };
      if (sql.startsWith("UPDATE afterhours.companion_relationships")) {
        if (sql.includes("memory_enabled=CASE"))
          rel.memory_enabled = args[2] ? false : rel.memory_enabled;
        else if (sql.includes("memory_enabled=$3"))
          rel.memory_enabled = args[2];
        else if (sql.includes("memory_enabled=true")) rel.memory_enabled = true;
        else if (sql.includes("memory_enabled=false"))
          rel.memory_enabled = false;
        rel.memory_generation++;
        rel.memory_since = new Date();
        return { rows: [{ ...rel }] };
      }
      if (sql.startsWith("DELETE FROM afterhours.companion_memories"))
        memories.length = 0;
      if (sql.startsWith("UPDATE afterhours.companion_memories SET generation"))
        for (const memory of memories) memory.generation = args[2];
      if (sql.startsWith("UPDATE afterhours.companion_actions"))
        for (const job of jobs)
          if (job.owner === args[0]) job.status = "cancelled";
      if (sql.includes("SELECT id,kind,content"))
        return { rows: memories.map((m) => ({ ...m })) };
      if (sql.startsWith("SELECT m.id,m.kind,m.content"))
        return {
          rows: memories
            .filter(
              (m) =>
                rel.memory_enabled && m.generation === rel.memory_generation,
            )
            .map((m) => ({ ...m })),
        };
      return { rows: [] };
    },
  };
  return { c, rel, memories, jobs, writes };
}

test("memory OFF retains visible saved facts but stops retrieval, new extraction and stale completions", async () => {
  const f = memoryFixture(),
    previous = f.rel.memory_generation;
  const off = await setMemorySettings(f.c, humanId, "mara", {
    memoryEnabled: false,
  });
  expect(off.memoryEnabled).toBe(false);
  expect(off.generation).toBe(previous + 1);
  expect(off.memories.map((m: any) => m.content)).toEqual([
    "Likes quiet weekends",
  ]);
  expect((await retrieveMemories(f.c, humanId, "mara")).memories).toEqual([]);
  expect(
    await saveExtractedMemories(f.c, humanId, "mara", previous, [
      { kind: "fact", content: "Stale reply", importance: 2 },
    ]),
  ).toBe(0);
  expect(
    await saveExtractedMemories(f.c, humanId, "mara", off.generation, [
      { kind: "fact", content: "New reply while off", importance: 2 },
    ]),
  ).toBe(0);
  expect(f.jobs.map((j) => j.status)).toEqual(["cancelled", "prepared"]);
  expect(
    f.writes.some((sql) =>
      sql.startsWith("DELETE FROM afterhours.companion_memories"),
    ),
  ).toBe(false);
});

test("explicit re-enable restores retained facts at a fresh generation, while Forget still deletes them", async () => {
  const f = memoryFixture();
  await setMemorySettings(f.c, humanId, "mara", { memoryEnabled: false });
  const oldOffGeneration = f.rel.memory_generation;
  const on = await setMemorySettings(f.c, humanId, "mara", {
    memoryEnabled: true,
  });
  expect(on.memoryEnabled).toBe(true);
  expect(on.generation).toBe(oldOffGeneration + 1);
  expect(
    (await retrieveMemories(f.c, humanId, "mara")).memories.map(
      (m: any) => m.content,
    ),
  ).toEqual(["Likes quiet weekends"]);
  expect(
    await saveExtractedMemories(f.c, humanId, "mara", oldOffGeneration, [
      { kind: "fact", content: "Pre-consent stale reply", importance: 1 },
    ]),
  ).toBe(0);
  const forgotten = await forgetMemories(f.c, humanId, "mara");
  expect(forgotten.memories).toEqual([]);
  expect(f.memories).toEqual([]);
});
