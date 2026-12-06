import { test, expect } from "@playwright/test";
import {
  memoryView,
  forgetMemories,
  retrieveMemories,
  sanitizeMemory,
} from "../server/companion/memory.mjs";
import { buildCompanionPrompt } from "../server/companion/planner.mjs";
import { personas } from "../server/companions/index.mjs";
function fixture() {
  const rels: any[] = ["mara", "noa"].map((key) => ({
    profile_id: "owner",
    companion_key: key,
    memory_enabled: true,
    share_memories: true,
    memory_generation: 1,
    memory_since: new Date(0),
  }));
  const memories: any[] = [
    {
      id: "own",
      profile_id: "owner",
      companion_key: "mara",
      kind: "preference",
      content: "Likes coffee",
      importance: 3,
      generation: 1,
      created_at: new Date(),
    },
    {
      id: "shared",
      profile_id: "owner",
      companion_key: "noa",
      kind: "preference",
      content: "Prefers quiet evenings",
      importance: 3,
      generation: 1,
      created_at: new Date(),
    },
    {
      id: "foreign",
      profile_id: "other",
      companion_key: "noa",
      kind: "fact",
      content: "PRIVATE OTHER ACCOUNT",
      importance: 5,
      generation: 1,
      created_at: new Date(),
    },
  ];
  const writes: any[] = [];
  const eligible = (m: any, target: string, sharing: boolean) =>
    m.profile_id === "owner" &&
    (m.companion_key === target ||
      (sharing &&
        rels.some(
          (r) =>
            r.companion_key === m.companion_key &&
            r.memory_enabled &&
            r.share_memories &&
            !r.blocked_at &&
            r.memory_generation === m.generation,
        )));
  const c = {
    query: async (sql: string, args: any[] = []) => {
      writes.push({ sql, args });
      if (sql.startsWith("SELECT * FROM afterhours.companion_relationships"))
        return {
          rows: rels
            .filter(
              (r) =>
                r.profile_id === args[0] &&
                (args[1] === undefined || r.companion_key === args[1]),
            )
            .map((r) => ({ ...r })),
        };
      if (sql.startsWith("SELECT id,kind,content"))
        return {
          rows: memories
            .filter(
              (m) => m.profile_id === args[0] && m.companion_key === args[1],
            )
            .map((m) => ({ ...m, sourceCompanionKey: m.companion_key })),
        };
      if (sql.startsWith("SELECT m.id,m.companion_key"))
        return {
          rows: memories
            .filter(
              (m) =>
                m.profile_id === args[0] &&
                m.id === args[2] &&
                eligible(m, args[1], args[3]),
            )
            .map((m) => ({ ...m, sourceCompanionKey: m.companion_key })),
        };
      if (sql.startsWith("SELECT m.id,m.kind,m.content"))
        return {
          rows: memories
            .filter(
              (m) =>
                m.profile_id === args[0] &&
                eligible(m, args[1], args[2]) &&
                (!sql.includes("m.companion_key<>$2") ||
                  m.companion_key !== args[1]),
            )
            .map((m) => ({ ...m, sourceCompanionKey: m.companion_key })),
        };
      if (
        sql.startsWith(
          "UPDATE afterhours.companion_relationships SET memory_generation",
        )
      ) {
        const r = rels.find(
          (r) => r.profile_id === args[0] && r.companion_key === args[1],
        );
        r.memory_generation++;
        r.memory_since = new Date();
        if (args[2]) r.memory_enabled = false;
        if (args[3]) r.share_memories = false;
        return { rows: [{ ...r }] };
      }
      if (sql.startsWith("DELETE FROM afterhours.companion_memories")) {
        for (let i = memories.length - 1; i >= 0; i--)
          if (
            memories[i].profile_id === args[0] &&
            memories[i].companion_key === args[1] &&
            (args[2] === null || memories[i].id === args[2])
          )
            memories.splice(i, 1);
      }
      if (sql.startsWith("UPDATE afterhours.companion_memories SET generation"))
        for (const m of memories)
          if (m.profile_id === args[0] && m.companion_key === args[1])
            m.generation = args[2];
      return { rows: [] };
    },
  };
  return { c, rels, memories, writes };
}
test("all shared facts visible to a companion are owner-visible with a source and deletable", async () => {
  const f = fixture();
  const view = await memoryView(f.c, "owner", "mara");
  expect(view.memories.map((m) => m.content)).toEqual([
    "Likes coffee",
    "Prefers quiet evenings",
  ]);
  expect(view.memories.find((m) => m.id === "shared").sourceCompanionKey).toBe(
    "noa",
  );
  const after = await forgetMemories(f.c, "owner", "mara", "shared");
  expect(after.memories.map((m) => m.id)).toEqual(["own"]);
  expect(f.memories.some((m) => m.id === "foreign")).toBe(true);
  await expect(
    forgetMemories(f.c, "owner", "mara", "foreign"),
  ).rejects.toMatchObject({ status: 404 });
});
test("shared deletion requires consent from target and source; forget-all stops reimport", async () => {
  for (const side of ["mara", "noa"]) {
    const f = fixture();
    f.rels.find((r) => r.companion_key === side).share_memories = false;
    await expect(
      forgetMemories(f.c, "owner", "mara", "shared"),
    ).rejects.toMatchObject({ status: 404 });
    expect(f.memories.some((m) => m.id === "shared")).toBe(true);
  }
  const f = fixture(),
    view = await forgetMemories(f.c, "owner", "mara");
  expect(view.shareAcrossCompanions).toBe(false);
  expect(view.memories).toEqual([]);
  expect((await retrieveMemories(f.c, "owner", "mara")).memories).toEqual([]);
  expect(f.memories.some((m) => m.id === "shared")).toBe(true);
});
test("older boundaries survive relevance scoring and prompt truncation", async () => {
  const f = fixture();
  f.memories.splice(0, 2);
  for (let i = 0; i < 20; i++)
    f.memories.push({
      id: "b" + i,
      profile_id: "owner",
      companion_key: "mara",
      kind: "boundary",
      content: "Do not discuss topic " + i,
      importance: 5,
      generation: 1,
      created_at: new Date(0),
    });
  for (let i = 0; i < 30; i++)
    f.memories.push({
      id: "f" + i,
      profile_id: "owner",
      companion_key: "mara",
      kind: "fact",
      content: "Interesting coffee preference " + i,
      importance: 5,
      generation: 1,
      created_at: new Date(),
    });
  const saved = await retrieveMemories(f.c, "owner", "mara", {
    text: "coffee preference",
  });
  expect(saved.memories.filter((m) => m.kind === "boundary")).toHaveLength(20);
  const prompt = buildCompanionPrompt({
    view: { members: [{}, {}] },
    persona: personas[0],
    memories: saved.memories,
    purpose: "chat",
  });
  const context = JSON.parse(prompt.messages[0].content);
  expect(context.memories.filter((m) => m.kind === "boundary")).toHaveLength(
    20,
  );
  expect(
    context.memories.filter((m) => m.kind !== "boundary").length,
  ).toBeLessThanOrEqual(8);
});
test("extractor receives no prior memory or persona biography, and crisis variants are not saved", () => {
  const prompt = buildCompanionPrompt({
    view: { members: [{}, {}] },
    persona: { ...personas[0], family: "CHARACTER_PRIVATE_DETAIL" },
    memories: [{ kind: "fact", content: "PREVIOUS_MEMORY_DETAIL" }],
    purpose: "memory",
  });
  expect(JSON.stringify(prompt)).not.toContain("CHARACTER_PRIVATE_DETAIL");
  expect(JSON.stringify(prompt)).not.toContain("PREVIOUS_MEMORY_DETAIL");
  for (const content of [
    "Player considered suicide.",
    "Player feels suicidal.",
    "Player attempted suicide.",
    "Player wants to die.",
    "Player shared self-harming details.",
  ])
    expect(
      sanitizeMemory({ kind: "emotional_note", content, importance: 5 }),
    ).toBeNull();
});
