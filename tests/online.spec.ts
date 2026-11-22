import { test, expect, type BrowserContext } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";
import { Pool } from "pg";

const fixturePath =
  process.env.AFTERHOURS_ONLINE_FIXTURES ??
  resolve(".env.online-fixtures.local");
const users: { email: string; password: string; name: string }[] = existsSync(
  fixturePath,
)
  ? JSON.parse(readFileSync(fixturePath, "utf8"))
  : [];
const base = process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173";
// These integration flows share reserved development accounts and their history.
test.describe.configure({ mode: "serial" });
const signIn = async (context: BrowserContext, index: number) => {
  const response = await context.request.post("/api/auth/sign-in/email", {
    data: { email: users[index].email, password: users[index].password },
    headers: { Origin: base },
  });
  expect(response.ok()).toBe(true);
  const tokenResponse = await context.request.get("/api/auth/token");
  expect(tokenResponse.ok()).toBe(true);
  return (await tokenResponse.json()).token as string;
};

test("online mood selection prioritizes the supplied cards for every game and keeps them out of lighter moods", async ({
  browser,
}) => {
  test.skip(users.length < 2, "Private account fixtures not configured");
  test.setTimeout(90000);
  const contexts = await Promise.all(
    [0, 1].map(() => browser.newContext({ baseURL: base })),
  );
  const roomIds: string[] = [];
  let tokens: string[] = [];
  try {
    tokens = await Promise.all(contexts.map((c, i) => signIn(c, i)));
    const call = async (i: number, data: unknown) => {
      const r = await contexts[i].request.post("/api/online/room", {
        data,
        headers: { Origin: base, Authorization: `Bearer ${tokens[i]}` },
      });
      expect(r.status()).toBe(200);
      return r.json();
    };
    for (const [mode, kind, deep, heat] of [
      ["truth", "truth", false, "afterdark"],
      ["truth", "dare", false, "afterdark"],
      ["never", "never", false, "afterdark"],
      ["likely", "likely", true, "afterdark"],
      ["rather", "rather", false, "afterdark"],
      ["rather", "rather", false, "chill"],
      ["rather", "rather", false, "bold"],
    ] as const) {
      const created = await call(0, {
        action: "create",
        input: { mode, heat, deep, rounds: 8 },
      });
      const roomId = created.room.id;
      roomIds.push(roomId);
      await call(1, { roomId, action: "join", invite: created.invite });
      let result = await call(0, { roomId, action: "start" });
      if (mode === "truth")
        result = await call(0, {
          roomId,
          action: "choose",
          input: { round: 1, kind },
        });
      expect(result.room.prompt.kind).toBe(kind);
      expect(result.room.prompt.id.startsWith("couples-20261119-")).toBe(
        heat === "afterdark",
      );
      if (kind === "rather") expect(result.room.prompt.options).toHaveLength(2);
      await call(0, { roomId, action: "leave" });
    }
  } finally {
    for (const roomId of roomIds)
      if (tokens[0])
        await contexts[0].request.post("/api/online/room", {
          data: { roomId, action: "leave" },
          headers: { Origin: base, Authorization: `Bearer ${tokens[0]}` },
        });
    await Promise.all(contexts.map((c) => c.close()));
  }
});
test("verified online accounts own their seats and choices stay private until reveal", async ({
  browser,
}) => {
  test.skip(users.length < 3, "Private account fixtures not configured");
  test.setTimeout(90000);
  const contexts = await Promise.all(
    [0, 1, 2].map(() => browser.newContext({ baseURL: base })),
  );
  let roomId = "";
  let tokens: string[] = [];
  try {
    tokens = await Promise.all(contexts.map((c, i) => signIn(c, i)));
    const call = async (i: number, body: unknown, status = 200) => {
      const r = await contexts[i].request.post("/api/online/room", {
        data: body,
        headers: { Authorization: `Bearer ${tokens[i]}`, Origin: base },
      });
      expect(r.status()).toBe(status);
      return r.json();
    };
    for (let i = 0; i < 3; i++)
      expect(
        (
          await contexts[i].request.post("/api/online/account", {
            data: {
              name: users[i].name,
              bio: "",
              avatar: i,
              color: i,
              adultConfirmed: true,
            },
            headers: { Authorization: `Bearer ${tokens[i]}` },
          })
        ).ok(),
      ).toBe(true);
    const created = await call(0, {
      action: "create",
      input: { mode: "rather", heat: "afterdark", rounds: 8, deep: true },
    });
    roomId = created.room.id;
    const req = (
      action: string,
      input: unknown = {},
      invite = created.invite,
    ) => ({ roomId, invite, action, input });
    await call(2, req("join", {}, "wrong-invitation"), 403);
    await call(2, req("poll"), 403);
    await call(
      0,
      req("join", {
        name: "Invented stranger",
        profileId: "00000000-0000-4000-8000-000000000001",
      }),
    );
    const roster = (await call(0, req("poll"))).room;
    expect(roster.members).toHaveLength(1);
    expect(roster.members[0].id).toBe(roster.you);
    expect(JSON.stringify(roster.members)).not.toContain("Invented stranger");
    await call(0, req("start"), 400);
    const joined = await call(1, req("join"));
    // A room holds up to eight, so a third person with the invitation can join
    // and, by leaving, hands the seat back.
    const third = await call(2, req("join"));
    expect(third.room.members).toHaveLength(3);
    await call(2, req("leave"));
    expect((await call(0, req("poll"))).room.members).toHaveLength(2);
    await call(2, req("poll"), 403);
    // Reproduce mobile background suspension without a 25-second sleep.
    // Only mutate this reserved development room, never a remote deployment.
    if (["127.0.0.1", "localhost"].includes(new URL(base).hostname)) {
      const localEnv = existsSync(".env") ? parse(readFileSync(".env")) : {};
      const pool = new Pool({
        connectionString: (
          process.env.DATABASE_URL ?? localEnv.DATABASE_URL
        )?.replace(/sslmode=require\b/, "sslmode=verify-full"),
      });
      try {
        await pool.query(
          "UPDATE afterhours.online_members SET seen_at=now()-interval '2 minutes' WHERE room_id=$1 AND profile_id=$2",
          [roomId, joined.room.you],
        );
        const away = (await call(0, req("poll"))).room.members.find(
          (member: { id: string }) => member.id === joined.room.you,
        );
        expect(away.online).toBe(false);
      } finally {
        await pool.end();
      }
    }
    await call(1, req("start"), 403);
    const started = await call(0, req("start"));
    const cardId = started.room.prompt.id;
    await call(
      1,
      req("answer", {
        round: 1,
        answer: { type: "choice", value: 1 },
        profileId: created.room.you,
      }),
    );
    const hidden = await call(0, req("poll"));
    expect(hidden.room.choices).toEqual([]);
    expect(hidden.room.yourAnswer).toBe(null);
    await call(
      1,
      req("answer", { round: 1, answer: { type: "choice", value: 0 } }),
      409,
    );
    const reveal = await call(
      0,
      req("answer", { round: 1, answer: { type: "choice", value: 0 } }),
    );
    expect(reveal.room.phase).toBe("reveal");
    expect(reveal.room.choices).toHaveLength(2);
    const serialized = JSON.stringify(reveal.room);
    expect(serialized).not.toContain(users[0].email);
    expect(serialized).not.toContain("invite_hash");
    const next = await call(0, req("next", { round: 1 }));
    expect(next.room.round).toBe(2);
    if (next.room.exhausted) {
      expect(next.room.phase).toBe("finished");
      expect(next.room.prompt).toBe(null);
    } else expect(next.room.prompt.id).not.toBe(cardId);
    await call(0, req("next", { round: 1 }), 409);
    await call(0, req("leave"));
    await call(1, req("poll"), 404);
    const pairGame = await call(0, {
      action: "create",
      input: { mode: "likely", heat: "afterdark", rounds: 8, deep: true },
    });
    roomId = pairGame.room.id;
    await call(1, { roomId, action: "join", invite: pairGame.invite });
    const pairStarted = await call(0, { roomId, action: "start" });
    expect(pairStarted.room.game).toBe("likely");
    expect(pairStarted.room.members).toHaveLength(2);
  } finally {
    if (roomId && tokens[0])
      await contexts[0].request.post("/api/online/room", {
        data: { roomId, action: "leave" },
        headers: { Authorization: `Bearer ${tokens[0]}`, Origin: base },
      });
    await Promise.all(contexts.map((c) => c.close()));
  }
});

test("two signed-in browsers share answers, reconnect, text, and a playable voice note", async ({
  browser,
}) => {
  test.skip(users.length < 2, "Private account fixtures not configured");
  test.setTimeout(240000);
  const a = await browser.newContext({
    baseURL: base,
    viewport: { width: 1440, height: 1000 },
  });
  const b = await browser.newContext({
    baseURL: base,
    viewport: { width: 390, height: 844 },
  });
  let token = "";
  let activeRoom = "";
  try {
    token = await signIn(a, 0);
    await signIn(b, 1);
    const host = await a.newPage(),
      guest = await b.newPage();
    await host.goto("/?online");
    await host
      .getByRole("button", { name: "Make it your own", exact: true })
      .click();
    await host.getByRole("switch", { name: "Go deeper", exact: true }).click();
    await host
      .getByRole("button", {
        name: "Would You Rather 2–8 players",
        exact: true,
      })
      .click();
    await host
      .getByRole("button", { name: "Create a private room", exact: true })
      .click();
    await expect(host.locator(".online-roster li")).toHaveCount(1);
    activeRoom = new URL(host.url()).searchParams.get("online") ?? "";
    await guest.goto(host.url());
    await expect(host.locator(".online-roster li")).toHaveCount(2, {
      timeout: 15000,
    });
    await host
      .getByRole("button", { name: "Start together", exact: true })
      .click();
    // A click dispatches the start request; wait for its actual UI result before
    // asserting the second browser's next poll against the remote development DB.
    await expect(host.locator(".online-choice-buttons button")).toHaveCount(2, {
      timeout: 20000,
    });
    await expect(guest.locator(".online-choice-buttons button")).toHaveCount(
      2,
      { timeout: 20000 },
    );
    const choice = await host
      .locator(".online-choice-buttons button")
      .first()
      .innerText();
    await host.locator(".online-choice-buttons button").first().click();
    await host.getByRole("button", { name: "Submit answer" }).click();
    await expect(host.getByText(/Your answer is in/)).toBeVisible();
    await guest.reload();
    await expect(guest.locator(".online-reveal")).toHaveCount(0);
    await guest.locator(".online-choice-buttons button").last().click();
    await guest.getByRole("button", { name: "Submit answer" }).click();
    for (const page of [host, guest]) {
      await expect(page.locator(".online-reveal li")).toHaveCount(2, {
        timeout: 15000,
      });
      await expect(page.locator(".online-reveal")).toContainText(choice);
    }
    await host
      .getByRole("button", { name: "Open chat and voice notes", exact: true })
      .click();
    await guest
      .getByRole("button", { name: "Open chat and voice notes", exact: true })
      .click();
    await guest
      .getByRole("textbox", { name: "Message the room", exact: true })
      .fill("A real message from a separate account.");
    await guest
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(
      host.getByText("A real message from a separate account.", {
        exact: true,
      }),
    ).toBeVisible({ timeout: 15000 });
    await host
      .getByRole("button", {
        name: `Reply to message from ${users[1].name}`,
        exact: true,
      })
      .click();
    await expect(host.locator(".message-reply-preview")).toContainText(
      "A real message from a separate account.",
    );
    await host
      .getByRole("textbox", { name: "Message the room", exact: true })
      .fill("@");
    await host
      .getByRole("group", { name: "Mention a player", exact: true })
      .getByRole("button")
      .filter({ hasText: users[1].name })
      .click();
    const tagged = `@${users[1].name} no wahala, tell me more.`;
    await host
      .getByRole("textbox", { name: "Message the room", exact: true })
      .fill(tagged);
    await host
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    const quoted = guest.locator(".chat-message").filter({ hasText: tagged });
    await expect(quoted.locator(".message-quote")).toContainText(
      "A real message from a separate account.",
      { timeout: 15000 },
    );
    await expect(quoted.locator("mark")).toHaveText(`@${users[1].name}`);
    await host
      .getByRole("button", {
        name: `Reply to message from ${users[1].name}`,
        exact: true,
      })
      .click();
    // A failed upload must keep the recorded preview available for retry.
    let failVoice = true;
    await host.route("**/api/online/room", async (route) => {
      const body = route.request().postDataJSON();
      if (
        failVoice &&
        body?.action === "send" &&
        body.input?.type === "voice"
      ) {
        failVoice = false;
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            error: "Temporary upload problem. Try again.",
          }),
        });
      } else await route.continue();
    });
    await host
      .getByRole("button", { name: "Record a voice note", exact: true })
      .click();
    await expect(
      host.getByRole("button", { name: "Stop recording", exact: true }),
    ).toBeVisible();
    await host.waitForTimeout(1400);
    await host
      .getByRole("button", { name: "Stop recording", exact: true })
      .click();
    await host
      .getByRole("button", { name: "Send voice note", exact: true })
      .click();
    await expect(
      host.getByRole("button", { name: "Send voice note", exact: true }),
    ).toBeEnabled();
    await expect(
      host.getByRole("button", {
        name: "Play voice note preview",
        exact: true,
      }),
    ).toBeVisible();
    await host
      .getByRole("button", { name: "Send voice note", exact: true })
      .click();
    const play = guest.getByRole("button", {
      name: `Play voice note from ${users[0].name}`,
      exact: true,
    });
    await expect(play).toBeVisible({ timeout: 15000 });
    await expect(
      guest
        .locator(".chat-message")
        .filter({ has: play })
        .locator(".message-quote"),
    ).toContainText("A real message from a separate account.");
    await play.click();
    await expect(
      guest.getByRole("button", {
        name: `Pause voice note from ${users[0].name}`,
        exact: true,
      }),
    ).toBeVisible();
    await guest
      .getByRole("button", {
        name: `Reply to voice note from ${users[0].name}`,
        exact: true,
      })
      .click();
    await expect(guest.locator(".message-reply-preview")).toContainText(
      "Voice note",
    );
    await guest
      .getByRole("textbox", { name: "Message the room", exact: true })
      .fill("Your voice note landed.");
    await guest
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(
      host
        .locator(".chat-message")
        .filter({ hasText: "Your voice note landed." })
        .locator(".message-quote"),
    ).toContainText("Voice note", { timeout: 20000 });
    await guest.reload();
    await guest.getByRole("button", { name: /^Open chat(?:,| and)/ }).click();
    await expect(
      guest
        .locator(".chat-message")
        .filter({ hasText: tagged })
        .locator("mark"),
    ).toHaveText(`@${users[1].name}`);
    expect(
      await guest.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    if (activeRoom && token)
      await a.request.post("/api/online/room", {
        data: { roomId: activeRoom, action: "leave" },
        headers: { Authorization: `Bearer ${token}`, Origin: base },
      });
    await Promise.all([a.close(), b.close()]);
  }
});

test("verified account profile edits persist without creating another player", async ({
  browser,
}) => {
  test.setTimeout(90000);
  test.skip(users.length < 3, "Private account fixtures not configured");
  const context = await browser.newContext({ baseURL: base });
  const token = await signIn(context, 2);
  try {
    const page = await context.newPage();
    await page.goto("/?online");
    await page.getByRole("button", { name: /^Your online profile/ }).click();
    await page
      .getByRole("textbox", { name: /What should we call you/ })
      .fill("QA Night Owl");
    await page.getByRole("button", { name: "Avatar 3", exact: true }).click();
    await page.getByRole("button", { name: "Rose", exact: true }).click();
    await page
      .getByRole("textbox", { name: /A little about you/ })
      .fill("One more round is always my idea.");
    const image = await page.evaluate(() => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 64;
      const context = canvas.getContext("2d")!;
      context.fillStyle = "#c38465";
      context.fillRect(0, 0, 64, 64);
      return canvas.toDataURL("image/png").split(",")[1];
    });
    await page.getByLabel("Upload a profile photo").setInputFiles({
      name: "profile.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    });
    await expect(page.locator(".profile-preview img")).toBeVisible();
    const saved = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/online/account") &&
        response.request().method() === "POST",
    );
    await page.getByRole("button", { name: "That’s me", exact: true }).click();
    expect((await saved).ok()).toBe(true);
    await page.reload();
    await page.getByRole("button", { name: /^Your online profile/ }).click();
    await expect(
      page.getByRole("textbox", { name: /What should we call you/ }),
    ).toHaveValue("QA Night Owl");
    await expect(
      page.getByRole("button", { name: "Avatar 3", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    await expect(
      page.getByRole("button", { name: "Rose", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("textbox", { name: /A little about you/ }),
    ).toHaveValue("One more round is always my idea.");
    const account = await context.request.get("/api/online/account", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const persisted = (await account.json()).profile;
    expect(persisted.name).toBe("QA Night Owl");
    expect(persisted.photo).toMatch(/^data:image\/jpeg;base64,/);
    await expect(page.locator(".profile-preview img")).toHaveAttribute(
      "src",
      persisted.photo,
    );
    const invalid = await context.request.post("/api/online/account", {
      headers: { Authorization: `Bearer ${token}`, Origin: base },
      data: { ...persisted, photo: "data:image/svg+xml;base64,PHN2Zy8+" },
    });
    expect(invalid.status()).toBe(400);
  } finally {
    await context.request.post("/api/online/account", {
      data: {
        name: users[2].name,
        bio: "",
        avatar: 2,
        color: 2,
        photo: null,
        adultConfirmed: true,
      },
      headers: { Authorization: `Bearer ${token}`, Origin: base },
    });
    await context.close();
  }
});
