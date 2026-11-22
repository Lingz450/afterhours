import { test, expect, type APIRequestContext } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { parse } from "dotenv";
import { Pool } from "pg";
import { connectionCards } from "../server/connection-cards.mjs";

const path =
  process.env.AFTERHOURS_ONLINE_FIXTURES ?? ".env.online-fixtures.local";
const fixtures = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : [];
const base = process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173";
const contexts: APIRequestContext[] = [];
const tokens: string[] = [];
const ids: string[] = [];
const rooms: string[] = [];
let pool: Pool;
let saved:
  { profile_id: string; card_id: string; played_at: Date }[] | undefined;
test.describe.configure({ mode: "serial" });
test.setTimeout(180000);
async function call(i: number, body: unknown, status = 200) {
  const response = await contexts[i].post("/api/online/room", {
    data: body,
    headers: {
      Origin: base,
      Authorization: `Bearer ${tokens[i]}`,
      "X-Afterhours-Edition": "2",
      "X-Afterhours-Games": "bothsides",
    },
  });
  expect(response.status()).toBe(status);
  return response.json();
}
async function create(mode: string, edition?: number) {
  const result = await call(0, {
    action: "create",
    input: {
      mode,
      heat: "chill",
      deep: false,
      rounds: 8,
      ...(edition ? { edition } : {}),
    },
  });
  rooms.push(result.room.id);
  await call(1, {
    action: "join",
    roomId: result.room.id,
    invite: result.invite,
  });
  return result.room.id as string;
}
const act = (
  i: number,
  roomId: string,
  action: string,
  input: unknown = {},
  status = 200,
) => call(i, { roomId, action, input }, status);
test.beforeAll(async ({ playwright }) => {
  test.skip(
    fixtures.length < 3 ||
      !["127.0.0.1", "localhost"].includes(new URL(base).hostname),
    "Reserved development fixtures and local server required.",
  );
  expect(
    fixtures
      .slice(0, 3)
      .every((f: { email: string }) => f.email.endsWith("@example.invalid")),
  ).toBe(true);
  const env = parse(readFileSync(".env"));
  expect(new URL(env.DIRECT_DATABASE_URL).hostname).toMatch(
    /^ep-noisy-leaf-b94jh74e(?:-pooler)?\./,
  );
  pool = new Pool({
    connectionString: env.DIRECT_DATABASE_URL.replace(
      /sslmode=require\b/,
      "sslmode=verify-full",
    ),
  });
  pool.on("error", () => {});
  for (let i = 0; i < 3; i++) {
    contexts[i] = await playwright.request.newContext({
      baseURL: base,
      maxRetries: 2,
    });
    expect(
      (
        await contexts[i].post("/api/auth/sign-in/email", {
          data: fixtures[i],
          headers: { Origin: base },
        })
      ).ok(),
    ).toBe(true);
    tokens[i] = (await (await contexts[i].get("/api/auth/token")).json()).token;
    const account = await (
      await contexts[i].get("/api/online/account", {
        headers: { Authorization: `Bearer ${tokens[i]}` },
      })
    ).json();
    expect(account.adultConfirmed).toBe(true);
    ids[i] = account.profile.id;
  }
  saved = (
    await pool.query(
      "SELECT * FROM afterhours.played_connection_cards WHERE profile_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows;
  await pool.query(
    "DELETE FROM afterhours.played_connection_cards WHERE profile_id=ANY($1::uuid[])",
    [ids],
  );
});
test.afterAll(async () => {
  test.setTimeout(180000);
  if (pool && saved) {
    await pool.query(
      "DELETE FROM afterhours.online_rooms WHERE id=ANY($1::uuid[]) AND host_profile_id=$2",
      [rooms, ids[0]],
    );
    await pool.query(
      "DELETE FROM afterhours.played_connection_cards WHERE profile_id=ANY($1::uuid[])",
      [ids],
    );
    if (saved.length)
      await pool.query(
        "INSERT INTO afterhours.played_connection_cards SELECT * FROM jsonb_populate_recordset(NULL::afterhours.played_connection_cards,$1::jsonb)",
        [JSON.stringify(saved)],
      );
  }
  await Promise.all(contexts.map((c) => c.dispose()));
  await pool?.end();
});
test("existing clients keep four-game mixes while new rooms can rotate every game", async () => {
  const legacy = await create("mix");
  const current = await create("mix", 2);
  const oldClientPoll = (roomId: string) =>
    contexts[0].post("/api/online/room", {
      data: { roomId, action: "poll" },
      headers: { Authorization: `Bearer ${tokens[0]}`, Origin: base },
    });
  expect((await oldClientPoll(legacy)).status()).toBe(200);
  expect((await oldClientPoll(current)).status()).toBe(409);
  const rows = (
    await pool.query(
      "SELECT id,game_roster FROM afterhours.online_rooms WHERE id=ANY($1::uuid[])",
      [[legacy, current]],
    )
  ).rows;
  expect(rows.find((r) => r.id === legacy).game_roster).toHaveLength(4);
  expect(rows.find((r) => r.id === current).game_roster).toEqual([
    "truth",
    "never",
    "likely",
    "rather",
    "lies",
    "knowme",
    "together",
    "bothsides",
  ]);
  let state = (await act(0, current, "start")).room;
  for (const game of [
    "truth",
    "never",
    "likely",
    "rather",
    "lies",
    "knowme",
    "together",
    "bothsides",
  ]) {
    expect(state.game).toBe(game);
    state = (await act(0, current, "skip", { round: state.round })).room;
  }
  await act(0, legacy, "leave");
  await act(0, current, "leave");
});
test("the lie stays secret, composition is immutable and retried safely, and only the other player guesses", async () => {
  const id = await create("lies", 2);
  const start = (await act(0, id, "start")).room;
  expect(start.phase).toBe("compose");
  const draft = {
    round: 1,
    statements: [
      "I have baked bread.",
      "I have been to the moon.",
      "I enjoy drawing.",
    ],
    lie: 1,
  };
  await act(1, id, "compose", draft, 403);
  await act(
    1,
    id,
    "answer",
    { round: 1, answer: { type: "choice", value: 0 } },
    409,
  );
  await act(
    0,
    id,
    "compose",
    { ...draft, statements: ["Same", "Same", "Different"] },
    400,
  );
  const repeated = await Promise.all([
    act(0, id, "compose", draft),
    act(0, id, "compose", draft),
  ]);
  expect(repeated[0].room.prompt.options).toEqual(
    repeated[1].room.prompt.options,
  );
  const guest = (await act(1, id, "poll")).room;
  expect(guest.phase).toBe("answer");
  expect(guest.outcome).toBeNull();
  expect(guest.choices).toEqual([]);
  expect(JSON.stringify(guest)).not.toMatch(
    /fingerprint|round_secret|correctIndex/,
  );
  await act(0, id, "compose", { ...draft, lie: 2 }, 409);
  await act(
    0,
    id,
    "answer",
    { round: 1, answer: { type: "choice", value: 0 } },
    403,
  );
  await act(2, id, "poll", {}, 403);
  const correct = guest.prompt.options.indexOf(draft.statements[1]);
  const answer = { round: 1, answer: { type: "choice", value: correct } };
  const reveal = (await act(1, id, "answer", answer)).room;
  expect(reveal.phase).toBe("reveal");
  expect(reveal.outcome).toMatchObject({
    correctIndex: correct,
    guessedRight: true,
  });
  await act(1, id, "answer", answer);
  await act(
    1,
    id,
    "answer",
    { round: 1, answer: { type: "choice", value: (correct + 1) % 3 } },
    409,
  );
  await act(1, id, "next", { round: 1 }, 403);
  expect((await act(0, id, "next", { round: 1 })).room.phase).toBe("compose");
  await act(0, id, "compose", { ...draft, round: 1 }, 409);
  expect(
    (await act(1, id, "compose", { round: 2, pass: true })).room.phase,
  ).toBe("reveal");
  await act(0, id, "leave");
});
test("knowing a player requires both private choices and records unseen questions across rooms", async () => {
  const id = await create("knowme", 2);
  let state = (await act(0, id, "start")).room;
  const first = state.prompt.id;
  expect(state.prompt.options).toHaveLength(4);
  expect(state.prompt.id).toContain("-chill-");
  state = (
    await act(0, id, "answer", {
      round: 1,
      answer: { type: "choice", value: 2 },
    })
  ).room;
  expect(state.choices).toEqual([]);
  expect(state.outcome).toBeNull();
  const peer = (await act(1, id, "poll")).room;
  expect(peer.yourAnswer).toBeNull();
  expect(peer.choices).toEqual([]);
  await act(0, id, "next", { round: 1 }, 409);
  await act(
    1,
    id,
    "answer",
    { round: 1, answer: { type: "choice", value: 4 } },
    400,
  );
  state = (
    await act(1, id, "answer", {
      round: 1,
      answer: { type: "choice", value: 2 },
    })
  ).room;
  expect(state.phase).toBe("reveal");
  expect(state.outcome.guessedRight).toBe(true);
  expect(state.choices).toHaveLength(2);
  await act(0, id, "leave");
  const next = await create("knowme", 2);
  expect((await act(0, next, "start")).room.prompt.id).not.toBe(first);
  await act(0, next, "leave");
});
test("together reveals choices first, then separately protects reflections and allows passes", async () => {
  const id = await create("together", 2);
  await act(0, id, "start");
  await act(
    0,
    id,
    "reflect",
    { round: 1, answer: { type: "done", text: "too soon" } },
    409,
  );
  await act(0, id, "answer", {
    round: 1,
    answer: { type: "choice", value: 0 },
  });
  let state = (
    await act(1, id, "answer", {
      round: 1,
      answer: { type: "choice", value: 1 },
    })
  ).room;
  expect(state.phase).toBe("reflect");
  expect(state.outcome.matched).toBe(false);
  expect(state.choices).toHaveLength(2);
  await act(0, id, "next", { round: 1 }, 409);
  const reflection = {
    round: 1,
    answer: { type: "done", text: "Only reveal this after both share." },
  };
  await act(0, id, "reflect", reflection);
  await act(0, id, "reflect", reflection);
  state = (await act(1, id, "poll")).room;
  expect(state.yourReflection).toBeNull();
  expect(state.reflections).toEqual([]);
  expect(JSON.stringify(state)).not.toContain(reflection.answer.text);
  await act(
    0,
    id,
    "reflect",
    { round: 1, answer: { type: "done", text: "Changed" } },
    409,
  );
  state = (await act(1, id, "reflect", { round: 1, answer: { type: "pass" } }))
    .room;
  expect(state.phase).toBe("reveal");
  expect(state.reflections).toHaveLength(2);
  await act(0, id, "next", { round: 1 });
  await act(0, id, "answer", { round: 2, answer: { type: "pass" } });
  state = (
    await act(1, id, "answer", {
      round: 2,
      answer: { type: "choice", value: 2 },
    })
  ).room;
  expect(state.phase).toBe("reveal");
  expect(state.outcome).toEqual({ passed: true });
  await act(0, id, "leave");
});
test("two real signed-in browsers complete each new game and reconnect without exposing hidden choices", async ({
  browser,
}) => {
  test.setTimeout(240000);
  const browsers = await Promise.all(
    [0, 1].map(async (i) =>
      browser.newContext({
        baseURL: base,
        viewport: { width: i ? 390 : 1440, height: 950 },
        storageState: await contexts[i].storageState(),
      }),
    ),
  );
  try {
    const pages = await Promise.all(browsers.map((c) => c.newPage()));
    for (const game of ["lies", "knowme", "together"]) {
      const id = await create(game, 2);
      for (const page of pages) await page.goto(`/?online=${id}`);
      await pages[0]
        .getByRole("button", { name: "Start together", exact: true })
        .click();
      if (game === "lies") {
        const statements = [
          "I have baked bread.",
          "I have walked on the moon.",
          "I enjoy drawing.",
        ];
        for (let i = 0; i < 3; i++)
          await pages[0]
            .getByLabel(`Statement ${i + 1}`, { exact: true })
            .fill(statements[i]);
        await pages[0]
          .getByRole("radio", { name: "This is my lie", exact: true })
          .nth(1)
          .check();
        await pages[0]
          .getByRole("button", { name: "Lock my statements", exact: true })
          .click();
        await expect(
          pages[1].locator(".connection-options button"),
        ).toHaveCount(3, { timeout: 15000 });
        await pages[1].reload();
        await pages[1]
          .locator(".connection-options button")
          .filter({ hasText: statements[1] })
          .click();
        await expect(
          pages[0].getByRole("heading", { name: "Lie spotted.", exact: true }),
        ).toBeVisible({ timeout: 15000 });
      } else {
        await pages[0].locator(".connection-options button").first().click();
        await pages[1].reload();
        await expect(pages[1].locator(".connection-choices")).toHaveCount(0);
        await pages[1].locator(".connection-options button").first().click();
        if (game === "together") {
          await pages[0]
            .getByLabel("Your reflection (optional)", { exact: true })
            .fill("I would enjoy hearing more about that.");
          await pages[0]
            .getByRole("button", { name: "Share my reflection", exact: true })
            .click();
          await expect(
            pages[1].getByText("I would enjoy hearing more about that.", {
              exact: true,
            }),
          ).toHaveCount(0);
          await pages[1]
            .getByRole("button", { name: "Pass the reflection", exact: true })
            .click();
          await expect(
            pages[1].getByText("I would enjoy hearing more about that.", {
              exact: true,
            }),
          ).toBeVisible({ timeout: 15000 });
        }
      }
      await expect(
        pages[0].getByRole("button", { name: "Next round", exact: true }),
      ).toBeEnabled({ timeout: 15000 });
      for (let i = 0; i < 2; i++) {
        expect(
          await pages[i].evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          ),
        ).toBe(false);
        await pages[i].screenshot({
          path: `../../work/new-game-${game}-${i ? "mobile" : "desktop"}.png`,
          fullPage: true,
        });
      }
      await act(0, id, "leave");
    }
  } finally {
    await Promise.all(browsers.map((c) => c.close()));
  }
});

test("new decks stop on exhaustion without changing the original played-card history", async () => {
  const old = (
    await pool.query(
      "SELECT count(*)::int n FROM afterhours.played_cards WHERE profile_id=ANY($1::uuid[])",
      [ids],
    )
  ).rows[0].n;
  for (const card of connectionCards.filter(
    (c) => c.kind === "knowme" && c.heat === "chill",
  ))
    await pool.query(
      "INSERT INTO afterhours.played_connection_cards(profile_id,card_id) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [ids[0], card.id],
    );
  const id = await create("knowme", 2);
  const state = (await act(0, id, "start")).room;
  expect(state.phase).toBe("finished");
  expect(state.exhausted).toBe(true);
  expect(
    (
      await pool.query(
        "SELECT count(*)::int n FROM afterhours.played_cards WHERE profile_id=ANY($1::uuid[])",
        [ids],
      )
    ).rows[0].n,
  ).toBe(old);
  await act(0, id, "leave");
});
