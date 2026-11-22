import { test, expect, type Page } from "@playwright/test";
import { validProfilePhoto } from "../server/profile-photo.mjs";
import AxeBuilder from "@axe-core/playwright";

const profile = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Maya",
  bio: "",
  avatar: 0,
  color: 0,
};
const ada = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Ada",
  bio: "Here for good conversation.",
  avatar: 2,
  color: 1,
  online: true,
  busy: false,
};
const tayo = {
  ...ada,
  id: "00000000-0000-4000-8000-000000000003",
  name: "Tayo",
  bio: "One more round?",
  online: false,
};
const config = { mode: "mix", heat: "chill", rounds: 8, deep: false };
const incoming = {
  id: "request-ada",
  player: ada,
  direction: "incoming",
  status: "pending",
  config,
  roomId: null,
  createdAt: new Date().toISOString(),
  expiresAt: new Date(Date.now() + 86400000).toISOString(),
};

async function mockDiscovery(
  page: Page,
  initial: Record<string, unknown> = {},
) {
  const state = {
    discoverable: true,
    busy: false,
    activeRoomId: null,
    requests: [] as (typeof incoming)[],
    blocked: [] as (typeof ada)[],
    ...initial,
  };
  const actions: Record<string, unknown>[] = [];
  const accountProfile = { ...profile, photo: null as string | null };
  let failList = false;
  await page.route("**/api/auth/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({
      json: path.endsWith("/token")
        ? { token: "ui.only.fake-token" }
        : {
            user: {
              id: "ui-only",
              name: profile.name,
              email: "maya@example.invalid",
              emailVerified: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            session: {
              id: "ui-session",
              userId: "ui-only",
              token: "ui-session",
              expiresAt: new Date(Date.now() + 86400000).toISOString(),
            },
          },
    });
  });
  await page.route("**/api/online/**", async (route) => {
    const url = new URL(route.request().url());
    const body = route.request().postDataJSON();
    if (url.pathname.endsWith("/account")) {
      if (body) Object.assign(accountProfile, body);
      return route.fulfill({
        json: { ok: true, profile: accountProfile, adultConfirmed: true },
      });
    }
    if (url.pathname.endsWith("/players")) {
      if (failList)
        return route.fulfill({
          status: 503,
          json: { error: "Players are taking a moment. Try again." },
        });
      const q = (url.searchParams.get("q") ?? "").toLowerCase();
      return route.fulfill({
        json: {
          players: [ada, tayo].filter(
            (p) =>
              p.name.toLowerCase().includes(q) &&
              (url.searchParams.get("online") !== "true" || p.online) &&
              !state.blocked.some((b) => b.id === p.id),
          ),
          hasMore: false,
        },
      });
    }
    if (url.pathname.endsWith("/discovery")) {
      if (body) {
        actions.push(body);
        if (body.action === "visibility") state.discoverable = body.visible;
        if (body.action === "nudge")
          state.requests.push({
            ...incoming,
            id: "sent-tayo",
            player: tayo,
            direction: "outgoing",
          });
        if (body.action === "decline")
          state.requests = state.requests.map((r) =>
            r.id === body.requestId ? { ...r, status: "declined" } : r,
          );
        if (body.action === "block") {
          state.blocked = [ada];
          state.requests = [];
        }
        if (body.action === "unblock") state.blocked = [];
      }
      return route.fulfill({ json: { ok: true, ...state } });
    }
    return route.fulfill({
      status: 400,
      json: { error: "UI fixture does not implement rooms." },
    });
  });
  await page.goto("/?online");
  await expect(
    page.getByRole("button", { name: "Find players", exact: true }),
  ).toBeVisible();
  return {
    state,
    accountProfile,
    actions,
    failPlayers: (fail: boolean) => {
      failList = fail;
    },
  };
}

for (const width of [320, 390, 768, 1440]) {
  test(`player discovery is readable, accessible and usable at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 950 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const mock = await mockDiscovery(page);
    await page
      .getByRole("button", { name: "Find players", exact: true })
      .click();
    const dialog = page.getByRole("dialog", { name: "Find your next player." });
    await expect(
      dialog.getByRole("heading", { name: "Ada", exact: true }),
    ).toBeVisible();
    await expect(dialog.getByText("Offline", { exact: true })).toBeVisible();
    const tayoRow = dialog.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: "Tayo", exact: true }),
    });
    await expect(
      dialog.getByRole("switch", { name: "Let people find me" }),
    ).toHaveCount(0);
    await expect(
      tayoRow.getByRole("button", { name: "Nudge", exact: true }),
    ).toBeEnabled();
    await dialog.getByText("Change", { exact: true }).click();
    await expect(dialog.getByLabel("Optional opener")).toHaveCount(1);
    await dialog.getByRole("combobox", { name: "Mood", exact: true }).click();
    await expect(
      page.getByRole("option", { name: "Bold", exact: true }),
    ).toBeVisible();
    await page.getByRole("option", { name: "Bold", exact: true }).click();
    await expect(
      dialog.getByRole("combobox", { name: "Mood", exact: true }),
    ).toBeFocused();
    await dialog.getByRole("combobox", { name: "Rounds", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("option", { name: "8", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("End");
    await expect(
      page.getByRole("option", { name: "24", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(
      dialog.getByRole("combobox", { name: "Rounds", exact: true }),
    ).toHaveText("24");
    await tayoRow.getByRole("button", { name: "Nudge", exact: true }).click();
    await expect(
      tayoRow.getByRole("button", { name: "Nudge sent", exact: true }),
    ).toBeVisible();
    expect(mock.actions.find((a) => a.action === "nudge")).toMatchObject({
      playerId: tayo.id,
      config: { ...config, heat: "bold", rounds: 24 },
    });
    await dialog.getByLabel("Find a player", { exact: true }).fill("Ada");
    await expect(
      dialog.getByRole("heading", { name: "Tayo", exact: true }),
    ).toHaveCount(0);
    await dialog.getByLabel("Online only", { exact: true }).check();
    await expect(
      dialog.getByRole("heading", { name: "Ada", exact: true }),
    ).toBeVisible();
    const tabs = dialog.getByRole("tab");
    await tabs.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      dialog.getByRole("tab", { name: "Nudges", exact: true }),
    ).toBeFocused();
    await expect(
      dialog.getByText("Waiting for a reply", { exact: true }),
    ).toBeVisible();
    await page.keyboard.press("End");
    await expect(
      dialog.getByRole("tab", { name: "Blocked", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Home");
    const audit = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      audit.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      ),
    ).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
    expect(await dialog.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
      false,
    );
    await page.screenshot({
      path: testInfo.outputPath(`discovery-${width}.png`),
      fullPage: true,
    });
  });
}

test("incoming nudge banner opens replies, decline is explicit, and blocking is reversible", async ({
  page,
}) => {
  const mock = await mockDiscovery(page, {
    discoverable: true,
    requests: [incoming],
  });
  await page.getByRole("button", { name: "View nudges", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Find your next player." });
  await expect(dialog.getByRole("tab", { name: /Nudges/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await dialog.getByRole("button", { name: "Decline", exact: true }).click();
  await expect(dialog.getByRole("status")).toContainText("Nudge declined");
  await dialog.getByRole("tab", { name: "People", exact: true }).click();
  await dialog.getByRole("button", { name: "Block Ada", exact: true }).click();
  const confirmation = page.getByRole("dialog").last();
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    audit.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
  await confirmation
    .getByRole("button", { name: "Block player", exact: true })
    .click();
  await dialog.getByRole("tab", { name: "Blocked", exact: true }).click();
  await dialog.getByRole("button", { name: "Unblock", exact: true }).click();
  expect(mock.actions.map((a) => a.action)).toEqual(
    expect.arrayContaining(["decline", "block", "unblock"]),
  );
});

test("accepted nudge opens the existing table even while both members count as busy", async ({
  page,
}) => {
  const roomId = "00000000-0000-4000-8000-000000000005";
  await mockDiscovery(page, {
    discoverable: true,
    busy: true,
    activeRoomId: roomId,
    requests: [
      { ...incoming, status: "accepted", direction: "outgoing", roomId },
    ],
  });
  await page.getByRole("button", { name: "Open table", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`online=${roomId}$`));
  expect(new URL(page.url()).searchParams.has("invite")).toBe(false);
});

test("directory failure can be retried and empty searches explain what happened", async ({
  page,
}) => {
  const mock = await mockDiscovery(page);
  mock.failPlayers(true);
  await page.getByRole("button", { name: "Find players", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "Players are taking a moment",
  );
  mock.failPlayers(false);
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ada", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Find a player", { exact: true }).fill("Nobody");
  await expect(
    page.getByRole("heading", { name: "No names match yet." }),
  ).toBeVisible();
});

test("profile photos are prepared, saved, reopened, and removable", async ({
  page,
}) => {
  const mock = await mockDiscovery(page);
  await page.getByRole("button", { name: "Your online profile" }).click();
  const dialog = page.getByRole("dialog", {
    name: "A face for your table.",
  });
  const input = dialog.getByLabel("Upload a profile photo");
  await input.setInputFiles({
    name: "bad.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg/>"),
  });
  await expect(dialog.getByRole("alert")).toHaveText(
    "Choose a JPG, PNG, or WebP photo.",
  );
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 800;
    canvas.height = 500;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#c38465";
    context.fillRect(0, 0, 800, 500);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await input.setInputFiles({
    name: "portrait.png",
    mimeType: "image/png",
    buffer: Buffer.from(data, "base64"),
  });
  const preview = dialog.locator(".profile-preview img");
  await expect(preview).toBeVisible();
  await expect
    .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBe(256);
  await dialog.getByRole("button", { name: "That’s me" }).click();
  await expect(dialog).not.toBeVisible();
  expect(validProfilePhoto(mock.accountProfile.photo)).toBe(true);
  await expect(
    page.getByRole("button", { name: "Your online profile" }).locator("img"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Your online profile" }).click();
  await expect(dialog.locator(".profile-preview img")).toBeVisible();
  await dialog.getByRole("button", { name: "Remove photo" }).click();
  await dialog.getByRole("button", { name: "That’s me" }).click();
  await expect(dialog).not.toBeVisible();
  expect(mock.accountProfile.photo).toBeNull();
  await expect(
    page
      .getByRole("button", { name: "Your online profile" })
      .locator("svg.profile-avatar"),
  ).toBeVisible();
});

test("profile photo validation rejects external URLs, SVG, oversized and malformed uploads", () => {
  for (const photo of [
    "https://example.com/photo.jpg",
    "data:image/svg+xml;base64,PHN2Zy8+",
    "data:image/jpeg;base64,AA==",
    "data:image/jpeg;base64," + "A".repeat(90000),
    "data:image/jpeg;base64,/9j/2Q==",
  ])
    expect(validProfilePhoto(photo)).toBe(false);
  expect(validProfilePhoto(null)).toBe(true);
});
