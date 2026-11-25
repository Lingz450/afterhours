import { test, expect, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { mockRoom, person, roomId, signedOut, type MockOptions } from "./helpers/mock-app";

/**
 * Whatever goes wrong in a room, the screen says which kind of problem it is,
 * calmly, and offers the one right next step. These tests use mocked routes:
 * they show what the screen does for each answer, not what the live server
 * sends (the server's codes are covered in room-status.spec.ts).
 */
const shots = process.env.AFTERHOURS_SHOTS;
const THEMES = ["dark", "light"] as const;
const WIDTHS = [1440, 390, 320] as const;

const reply = (status: number, code: string, error: string) => ({
  status,
  json: { ok: false, error, code },
});
const notMember = () =>
  reply(403, "not_member", "You’re no longer at this table.");
const closed = () =>
  reply(404, "room_closed", "The host closed this room. Start a new room to keep playing.");
const expired = () =>
  reply(404, "room_expired", "This room has expired. Start a new room to keep playing.");

async function open(
  page: Page,
  o: MockOptions & { theme?: (typeof THEMES)[number]; width?: number } = {},
) {
  const { theme = "dark", width = 1440, ...rest } = o;
  await page.addInitScript((t) => localStorage.setItem("afterhours-theme", t), theme);
  await page.setViewportSize({ width, height: width < 500 ? 780 : 900 });
  return mockRoom(page, { game: "knowme", invite: "invite-token-1", ...rest });
}
const notice = (page: Page, id: string) => page.locator(`[data-notice="${id}"]`);
const connection = (page: Page) => page.locator("[data-connection]");
async function noSideways(page: Page) {
  const wide = await page.evaluate(() => ({
    page: document.documentElement.scrollWidth - window.innerWidth,
    body: document.body.scrollWidth - window.innerWidth,
  }));
  expect(wide.page).toBeLessThanOrEqual(0);
  expect(wide.body).toBeLessThanOrEqual(0);
}
async function picture(page: Page, name: string, theme: string, width: number) {
  if (!shots) return;
  mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: `${shots}/connection-${name}-${theme}-${width}.png`, fullPage: true });
}

test.describe("the first join does not get stuck", () => {
  test("a first join lost to a weak connection is tried again as a join, not a poll", async ({ page }) => {
    const actions: string[] = [];
    let joins = 0;
    await open(page, {
      respond: (body) => {
        actions.push(String(body.action));
        // The server only seats someone on a join, as the real one does: a
        // poll from someone who never got seated is "not a member".
        if (body.action === "join" && ++joins === 1) return "abort";
        if (body.action === "poll" && joins < 2) return notMember();
      },
    });
    await expect(page.locator(".online-play")).toBeVisible({ timeout: 15000 });
    expect(actions.slice(0, 2)).toEqual(["join", "join"]);
    await expect(page.getByText(/not a member/i)).toHaveCount(0);
    await expect(page.locator("[data-notice]")).toHaveCount(0);
    await expect(connection(page)).toHaveAttribute("data-connection", "connected");
  });

  test("while it keeps failing, the loading screen says why instead of sitting silent", async ({ page }) => {
    await open(page, { respond: () => reply(503, "", "The room is taking a moment. Try again.") });
    await expect(page.getByRole("heading", { name: "Opening your room…" })).toBeVisible();
    await expect(page.getByText(/can’t reach Afterhours right now/)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("Trying again…")).toBeVisible();
  });
});

test.describe("a brief blip stays quiet", () => {
  test("one failed poll shows nothing, and the table keeps working", async ({ page }) => {
    let polls = 0;
    await open(page, {
      respond: (body) => {
        if (body.action === "poll" && ++polls === 2) return "abort";
      },
    });
    await expect(page.locator(".online-play")).toBeVisible();
    await expect.poll(() => polls, { timeout: 15000 }).toBeGreaterThanOrEqual(4);
    await expect(page.locator("[data-notice]")).toHaveCount(0);
    await expect(connection(page)).toHaveAttribute("data-connection", "connected");
    await expect(page.locator(".online-room-error")).toHaveCount(0);
  });
});

test.describe("your own connection", () => {
  test("offline says so, then reconnects by itself when the connection is back", async ({ page, context }) => {
    await open(page);
    await expect(page.locator(".online-play")).toBeVisible();
    await context.setOffline(true);
    await expect(notice(page, "offline")).toBeVisible();
    await expect(page.getByText("You’re offline.")).toBeVisible();
    await expect(page.getByText("We’ll reconnect when your connection is back.")).toBeVisible();
    await expect(connection(page)).toHaveText(/Reconnecting/);
    await expect(page.getByRole("button", { name: /Submit answer/ })).toBeDisabled();
    await context.setOffline(false);
    await expect(page.locator("[data-notice]")).toHaveCount(0, { timeout: 8000 });
    await expect(connection(page)).toHaveAttribute("data-connection", "connected");
  });

  test("server trouble says so, and clears when the server is back", async ({ page }) => {
    let down = false;
    await open(page, {
      respond: (body) => {
        if (down && body.action === "poll") return reply(503, "", "The room is taking a moment. Try again.");
      },
    });
    await expect(page.locator(".online-play")).toBeVisible();
    down = true;
    await expect(notice(page, "server")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("We can’t reach Afterhours right now.")).toBeVisible();
    await expect(page.getByText(/HTTP|503|taking a moment/)).toHaveCount(0);
    down = false;
    await page.getByRole("button", { name: "Try now" }).click();
    await expect(page.locator("[data-notice]")).toHaveCount(0, { timeout: 8000 });
  });

  test("coming back to the page does not wait out a slow retry", async ({ page }) => {
    let polls = 0;
    let down = true;
    await open(page, {
      respond: (body) => {
        if (body.action === "poll") {
          polls++;
          if (down) return "abort";
        }
      },
    });
    await expect(page.locator(".online-play")).toBeVisible();
    await expect(notice(page, "network")).toBeVisible({ timeout: 20000 });
    down = false;
    const before = polls;
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(page.locator("[data-notice]")).toHaveCount(0, { timeout: 4000 });
    expect(polls).toBeGreaterThan(before);
  });
});

test.describe("your seat", () => {
  test("no longer at the table, with your invite link: sit down again", async ({ page }) => {
    // Seated on the first join, then given up (by another tab, say).
    let removed = false;
    let joins = 0;
    const actions: string[] = [];
    await open(page, {
      respond: (body) => {
        actions.push(String(body.action));
        if (body.action === "poll" && removed) return notMember();
        if (body.action === "join") removed = ++joins === 1;
      },
    });
    await expect(notice(page, "not-member")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("You’re no longer at this table.")).toBeVisible();
    await expect(page.getByText(/invite link can take you back/)).toBeVisible();
    await expect(page.getByText(/not a member/i)).toHaveCount(0);
    // It stops asking while nothing can change.
    const asked = actions.length;
    await page.waitForTimeout(3500);
    expect(actions.length).toBe(asked);
    await page.getByRole("button", { name: "Take a seat again" }).click();
    await expect(page.locator("[data-notice]")).toHaveCount(0, { timeout: 8000 });
    expect(actions.at(-1)).not.toBe("poll");
  });

  test("no longer at the table, and no link on this device: find players", async ({ page }) => {
    await open(page, {
      invite: "",
      respond: (body) => (body.action === "poll" ? notMember() : undefined),
    });
    await page.goto(`/?online=${roomId}`);
    await expect(notice(page, "not-member")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/Ask the host to send the invite link again/)).toBeVisible();
    await page.getByRole("button", { name: "Find players" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("a room that needs its invite link says so instead of loading forever", async ({ page }) => {
    await open(page, {
      invite: "",
      respond: () =>
        reply(403, "invite_required", "You need the invite link to join this room. Ask the host to send it again."),
    });
    await expect(page.getByRole("heading", { name: "This room needs its invite link." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Opening your room…" })).toHaveCount(0);
  });

  test("a full table says so and offers a room of your own", async ({ page }) => {
    await open(page, { respond: () => reply(409, "room_full", "This room is full.") });
    await expect(page.getByRole("heading", { name: "This table has no free seats." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Start a new room" })).toBeVisible();
  });

  test("the host closed the room: say so and start a new one", async ({ page }) => {
    let closedNow = false;
    await open(page, {
      you: 1,
      respond: (body) => (closedNow && body.action === "poll" ? closed() : undefined),
    });
    await expect(page.locator(".online-play")).toBeVisible();
    closedNow = true;
    await expect(notice(page, "closed")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("The host closed this room.")).toBeVisible();
    await page.getByRole("button", { name: "Start a new room" }).click();
    await expect(page.getByRole("heading", { name: "What are we playing?" })).toBeVisible();
  });

  test("an expired room says so and offers a new one", async ({ page }) => {
    await open(page, { respond: () => expired() });
    await expect(page.getByRole("heading", { name: "This room has expired." })).toBeVisible();
    await expect(page.getByText(/30 minutes/)).toBeVisible();
    await page.getByRole("button", { name: "Start a new room" }).click();
    await expect(page.getByRole("heading", { name: "What are we playing?" })).toBeVisible();
  });

  test("a table from a newer Afterhours asks for a reload", async ({ page }) => {
    await open(page, {
      respond: () => reply(409, "reload_needed", "Afterhours has been updated. Reload to join this table."),
    });
    await expect(page.getByRole("heading", { name: "Afterhours has just been updated." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reload" })).toBeVisible();
    await expect(page.getByText(/Reload Afterhours/)).toHaveCount(0);
  });

  test("a sentence the server wrote for one tap is shown plainly and can be dismissed", async ({ page }) => {
    await open(page, {
      respond: (body) =>
        body.action === "answer"
          ? { status: 409, json: { ok: false, error: "This card has changed. Read the current card." } }
          : undefined,
    });
    await page.getByRole("button", { name: /^A / }).click();
    await page.getByRole("button", { name: "Submit answer", exact: true }).click();
    await expect(page.getByText("This card has changed. Read the current card.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reconnect" })).toHaveCount(0);
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(page.getByText("This card has changed.")).toHaveCount(0);
  });
});

test.describe("the other player", () => {
  const away = (state: any) => {
    state.members[1].online = false;
  };

  test("away: a small line at the top and a fuller note while we wait", async ({ page }) => {
    const state = await open(page);
    await expect(page.locator(".online-play")).toBeVisible();
    away(state);
    await expect(page.locator('[data-presence="away"]')).toHaveText("Ada is away");
    await expect(page.locator('[data-presence-note="away"]')).toContainText("Ada is away.");
    await expect(page.locator('[data-presence-note="away"]')).toContainText(
      "They may have lost signal, so the game waits for them.",
    );
    // Not long enough for a way to carry on yet.
    await expect(page.getByRole("button", { name: /Pass this round/ })).toHaveCount(0);
    state.members[1].online = true;
    await expect(page.locator('[data-presence="away"]')).toHaveCount(0, { timeout: 8000 });
  });

  test("away for a while: the host can pass the round, and the seat stays", async ({ page }) => {
    await page.clock.install();
    const actions: string[] = [];
    const state = await open(page, {
      respond: (body) => {
        actions.push(String(body.action));
      },
    });
    await expect(page.locator(".online-play")).toBeVisible();
    state.members[1].online = false;
    await expect(page.locator('[data-presence="away"]')).toBeVisible();
    await expect(page.getByRole("button", { name: /Pass this round/ })).toHaveCount(0);
    await page.clock.fastForward(60000);
    const pass = page.getByRole("button", { name: /Pass this round/ }).first();
    await expect(pass).toBeVisible({ timeout: 8000 });
    await expect(page.getByText("Their seat stays theirs.")).toBeVisible();
    await pass.click();
    await expect.poll(() => actions).toContain("skip");
    expect(actions).not.toContain("leave");
  });

  test("a guest cannot pass the round for the host", async ({ page }) => {
    await page.clock.install();
    const state = await open(page, { you: 1 });
    await expect(page.locator(".online-play")).toBeVisible();
    state.members[0].online = false;
    await expect(page.locator('[data-presence-note="away"]')).toContainText("Maya is away.");
    await page.clock.fastForward(60000);
    await page.waitForTimeout(6000);
    await expect(page.getByRole("button", { name: /Pass this round/ })).toHaveCount(0);
  });

  test("left a bigger table: say so, then let it fade when the next round starts", async ({ page }) => {
    const state = await open(page, { members: 3 });
    await expect(page.locator(".online-play")).toBeVisible();
    const kofi = state.members.pop();
    state.revision += 1;
    await expect(page.locator('[data-presence="left"]')).toHaveText(`${kofi.name} left`);
    await expect(page.locator('[data-presence-note="left"]')).toContainText(`${kofi.name} left the room.`);
    state.round += 1;
    state.revision += 1;
    await expect(page.locator('[data-presence="left"]')).toHaveCount(0, { timeout: 8000 });
  });

  test("left a two-player table (seat kept): left, not lost signal", async ({ page }) => {
    const state = await open(page);
    await expect(page.locator(".online-play")).toBeVisible();
    state.members[1].online = false;
    state.members[1].left_room = true;
    await expect(page.locator('[data-presence="left"]')).toHaveText("Ada left");
    await expect(page.getByText(/If they come back, the game picks up where it was/).first()).toBeVisible();
    await expect(page.locator('[data-presence="away"]')).toHaveCount(0);
  });

  test("in the lounge too", async ({ page }) => {
    const state = await open(page, { phase: "waiting" });
    await expect(page.getByRole("heading", { name: /Your room’s open/ })).toBeVisible();
    state.members[1].online = false;
    await expect(page.locator('[data-presence="away"]')).toHaveText("Ada is away");
  });
});

test.describe("the side chat", () => {
  test("says what is wrong in the chat itself, and keeps your draft", async ({ page, context }) => {
    await open(page);
    await expect(page.locator(".online-play")).toBeVisible();
    await page.getByRole("button", { name: /Open chat/ }).click();
    const box = page.getByLabel("Message the room");
    await box.fill("Still here — back in a second");
    await context.setOffline(true);
    const chatNotice = page.locator("[data-chat-notice]");
    await expect(chatNotice).toContainText("You’re offline.");
    await expect(chatNotice).toContainText("We’ll reconnect when your connection is back.");
    await expect(box).toHaveValue("Still here — back in a second");
    await context.setOffline(false);
    await expect(chatNotice).toHaveCount(0, { timeout: 8000 });
  });

  test("a message that does not go through says the draft is still there", async ({ page }) => {
    await open(page, {
      respond: (body) => (body.action === "send" ? "abort" : undefined),
    });
    await expect(page.locator(".online-play")).toBeVisible();
    await page.getByRole("button", { name: /Open chat/ }).click();
    const box = page.getByLabel("Message the room");
    await box.fill("hello again");
    await box.press("Enter");
    await expect(page.getByText(/Your draft is still here/).first()).toBeVisible();
    await expect(box).toHaveValue("hello again");
  });
});

test.describe("an invitation link that cannot be used says why", () => {
  const gone = (code: string, status = 404) => ({
    status,
    json: { ok: false, error: "x", code },
  });
  for (const [code, heading, extra] of [
    ["room_closed", "This room was closed.", /new invitation/],
    ["room_expired", "This invitation has expired.", /new invitation/],
    ["room_full", "This table is full.", /make room/],
    ["room_unavailable", "This seat is unavailable.", /new invitation/],
  ] as const)
    test(`${code}: "${heading}"`, async ({ page }) => {
      await signedOut(page);
      await page.route("**/api/invitation", (route) => route.fulfill(gone(code)));
      await page.goto(`/?online=${roomId}&invite=tok-123`);
      await expect(page.locator(".invite-welcome")).toContainText(heading, { timeout: 30000 });
      await expect(page.locator(".invite-welcome")).toContainText(extra);
      await expect(page.locator(".invite-welcome")).toContainText("create your own table");
    });
  test("no signal is not blamed on the link, and trying again works", async ({ page }) => {
    await signedOut(page);
    let down = true;
    await page.route("**/api/invitation", (route) =>
      down
        ? route.abort("internetdisconnected")
        : route.fulfill({
            json: {
              host: { name: "Ada", bio: "", avatar: 2, color: 1 },
              plan: { mode: "mix", heat: "chill", deep: false, rounds: 8 },
              table: { players: 1, capacity: 8, started: false },
            },
          }),
    );
    await page.goto(`/?online=${roomId}&invite=tok-123`);
    await expect(page.getByText("We couldn’t open this invitation.")).toBeVisible({ timeout: 30000 });
    await expect(page.getByText(/Your link is fine/)).toBeVisible();
    down = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByText("Ada saved you a seat.")).toBeVisible();
  });
});

// One look at every message, in both themes, at phone and desktop widths.
type Scenario = {
  name: string;
  opts: (state: { down: boolean }) => MockOptions;
  ready: (page: Page) => Promise<void>;
  after?: (page: Page, state: any) => Promise<void>;
};
const scenarios: Scenario[] = [
  {
    name: "offline",
    opts: () => ({}),
    ready: async (page) => {
      await expect(page.locator(".online-play")).toBeVisible();
      await page.context().setOffline(true);
      await expect(notice(page, "offline")).toBeVisible();
    },
  },
  {
    name: "server",
    opts: (s) => ({
      respond: (b) => (s.down && b.action === "poll" ? reply(503, "", "x") : undefined),
    }),
    ready: async (page) => {
      await expect(page.locator(".online-play")).toBeVisible();
    },
    after: async (page) => {
      await expect(notice(page, "server")).toBeVisible({ timeout: 15000 });
    },
  },
  {
    name: "not-member",
    opts: () => ({ respond: (b) => (b.action === "poll" ? notMember() : undefined) }),
    ready: async (page) => {
      await expect(notice(page, "not-member")).toBeVisible({ timeout: 15000 });
    },
  },
  {
    name: "closed",
    opts: () => ({ respond: () => closed() }),
    ready: async (page) => {
      await expect(notice(page, "closed")).toBeVisible();
    },
  },
  {
    name: "expired",
    opts: () => ({ respond: () => expired() }),
    ready: async (page) => {
      await expect(notice(page, "expired")).toBeVisible();
    },
  },
  {
    name: "away",
    opts: () => ({}),
    ready: async (page) => {
      await expect(page.locator(".online-play")).toBeVisible();
    },
    after: async (page, state) => {
      state.members[1].online = false;
      await expect(page.locator('[data-presence-note="away"]')).toBeVisible();
    },
  },
  {
    name: "left",
    opts: () => ({ members: 3 }),
    ready: async (page) => {
      await expect(page.locator(".online-play")).toBeVisible();
    },
    after: async (page, state) => {
      state.members.pop();
      state.revision += 1;
      await expect(page.locator('[data-presence-note="left"]')).toBeVisible();
    },
  },
];
for (const scenario of scenarios)
  for (const theme of THEMES)
    for (const width of WIDTHS)
      test(`look: ${scenario.name}, ${theme}, ${width}px`, async ({ page }) => {
        const flags = { down: false };
        const state = await open(page, { theme, width, ...scenario.opts(flags) });
        await scenario.ready(page);
        flags.down = true;
        await scenario.after?.(page, state);
        await page.waitForTimeout(400);
        await noSideways(page);
        // The main message and its button are on screen and readable.
        const box = page.locator("[data-notice], [data-presence-note]").first();
        await expect(box).toBeVisible();
        const rect = await box.boundingBox();
        expect(rect!.x).toBeGreaterThanOrEqual(0);
        expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 0.5);
        await picture(page, scenario.name, theme, width);
      });

// Keep the people helper referenced so a future mock change shows up here.
void person;
