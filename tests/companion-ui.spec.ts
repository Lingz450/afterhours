import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";

const out =
  "C:/Users/Admin/Documents/Codex/2026-11-19/afterhours-continuation/outputs/companions-ui";
const me = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Maya",
  bio: "",
  avatar: 0,
  color: 0,
};
const ai = {
  id: "00000000-0000-4000-8000-000000000002",
  name: "Mara",
  bio: "A night owl with a quick comeback.",
  avatar: 2,
  color: 1,
  isCompanion: true,
  companionKey: "mara",
  online: true,
};
const roomId = "00000000-0000-4000-8000-000000000009";
const personas = ["Mara", "Ellis", "Tobi", "Jules", "Noa"].map((name, i) => ({
  key: name.toLowerCase(),
  name,
  bio: [
    "A night owl with a quick comeback.",
    "Quiet thoughts, unexpected opinions.",
    "Your Lagos hype friend.",
    "Dry humour. A competitive streak.",
    "Romantic, curious, and a little playful.",
  ][i],
  age: 26 + i,
  avatar: i,
  color: i,
  bestAt: ["takes", "rather"],
  flirtLevel: i % 3,
}));
async function mock(
  page: Page,
  options: {
    phase?: string;
    guest?: boolean;
    departed?: boolean;
    configured?: boolean;
    failedCatalogue?: boolean;
    savedMemoryEnabled?: boolean;
    dailyPaused?: boolean;
  } = {},
) {
  const actions: any[] = [];
  const state: any = {
    id: roomId,
    revision: 1,
    hostId: me.id,
    you: options.guest ? "guest" : me.id,
    members: [
      { ...me, online: true },
      ...(options.departed
        ? [{ ...me, id: "remaining-human", name: "Ada", online: true }]
        : [ai]),
      ...(options.guest
        ? [{ ...me, id: "guest", name: "Friend", online: true }]
        : []),
    ],
    mode: "takes",
    heat: "chill",
    deep: false,
    round: 1,
    rounds: 8,
    game: "takes",
    phase: options.phase ?? "waiting",
    turnId: me.id,
    capacity: 8,
    prompt: {
      id: "mock-card",
      kind: "takes",
      text: "A spontaneous night out beats a perfectly planned evening.",
      options: ["Strongly disagree", "Disagree", "Agree", "Strongly agree"],
    },
    exhausted: false,
    complete: false,
    responded: [],
    yourAnswer: null,
    choices: [],
    outcome: null,
    typing: [],
    reflections: [],
    reflectionResponded: [],
    messages: options.departed
      ? [
          {
            id: "old-ai-message",
            authorId: ai.id,
            author: ai.name,
            authorAvatar: 2,
            authorColor: 1,
            authorIsCompanion: true,
            authorCompanionKey: "mara",
            type: "text",
            text: "I vote for a tiny adventure.",
            round: 1,
            time: Date.now() - 10000,
          },
          {
            id: "reply",
            authorId: me.id,
            author: me.name,
            type: "text",
            text: "Sounds like a plan.",
            round: 1,
            time: Date.now(),
            reply: {
              id: "old-ai-message",
              authorId: ai.id,
              author: ai.name,
              isCompanion: true,
              companionKey: "mara",
              type: "text",
              text: "I vote for a tiny adventure.",
            },
          },
        ]
      : [],
    companion: options.departed
      ? null
      : {
          key: "mara",
          profileId: ai.id,
          status: "idle",
          warmup: true,
          keepOnJoin: false,
          removeRequested: false,
        },
  };
  const feedback: any[] = [
    {
      id: "feedback-one",
      companionKey: "mara",
      companionName: "Mara",
      isCompanion: true,
      reason: "uncomfortable",
      note: "A response crossed a boundary.",
      evidence: [
        {
          author: "Mara",
          isCompanion: true,
          text: "A mocked response for review.",
        },
      ],
      status: "open",
      createdAt: new Date().toISOString(),
    },
  ];
  const memory: any = {
    companionKey: "mara",
    memoryEnabled: false,
    shareAcrossCompanions: false,
    memories: [
      {
        id: "one",
        kind: "preference",
        content: "Enjoys thoughtful Would You Rather questions.",
      },
      { id: "two", kind: "boundary", content: "Prefers a gentle pace." },
    ],
  };
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      json: new URL(route.request().url()).pathname.endsWith("/token")
        ? { token: "ui.only.fake-token" }
        : {
            user: {
              id: "ui-only",
              name: me.name,
              email: "maya@example.invalid",
              emailVerified: true,
            },
            session: {
              id: "ui-session",
              userId: "ui-only",
              token: "ui-session",
              expiresAt: new Date(Date.now() + 86400000).toISOString(),
            },
          },
    }),
  );
  await page.route("**/api/online/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = route.request().postDataJSON();
    if (body) actions.push({ path, ...body });
    if (path.endsWith("/account"))
      return route.fulfill({
        json: { ok: true, profile: me, adultConfirmed: true },
      });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: {
          ok: true,
          discoverable: false,
          busy: false,
          activeRoomId: null,
          requests: [],
          blocked: [],
        },
      });
    if (path.endsWith("/companions")) {
      if (!body) {
        if (options.failedCatalogue)
          return route.fulfill({ status: 503, json: { error: "Unavailable" } });
        return route.fulfill({
          json: {
            enabled: true,
            configured: options.configured ?? true,
            personas,
            relationships: [
              {
                companionKey: "mara",
                profileId: ai.id,
                name: "Mara",
                memoryEnabled: options.savedMemoryEnabled ?? false,
                shareAcrossCompanions: false,
                nightsPlayed: 2,
                blocked: false,
              },
            ],
          },
        });
      }
      if (body.action === "remove") {
        state.members = state.members.filter((m: any) => !m.isCompanion);
        state.companion = null;
        state.revision++;
      }
      if (body.action === "request-remove") {
        state.companion.removeRequested = true;
        state.revision++;
      }
      if (body.action === "add") {
        state.companion.keepOnJoin = body.keepOnJoin;
        state.revision++;
      }
      return route.fulfill({ json: { room: state, invite: "mock-invite" } });
    }
    if (path.endsWith("/companion-memory")) {
      if (body?.action === "settings")
        Object.assign(memory, {
          memoryEnabled: body.memoryEnabled,
          shareAcrossCompanions: body.shareAcrossCompanions,
        });
      if (body?.action === "delete")
        memory.memories = memory.memories.filter(
          (m: any) => m.id !== body.memoryId,
        );
      if (body?.action === "forget") memory.memories = [];
      return route.fulfill({ json: memory });
    }
    if (path.endsWith("/companion-usage"))
      return route.fulfill({
        json: {
          totals: { calls: 12, costUsd: 0.012 },
          daily: [{ day: "2026-12-05", calls: 12, costUsd: 0.012 }],
          models: [{ model: "Mock model", calls: 12, costUsd: 0.012 }],
          purposes: [{ purpose: "game", calls: 12, costUsd: 0.012 }],
          projectedMonthlyUsd: 0.36,
          limits: { global_monthly_usd: 50 },
        },
      });
    if (path.endsWith("/review")) {
      if (body?.kind === "companion")
        feedback[0].status =
          body.action === "resolve" ? "resolved" : "dismissed";
      return route.fulfill({
        json: { reports: [], companionFeedback: feedback },
      });
    }
    if (path.endsWith("/daily"))
      return route.fulfill({
        json: {
          card: {
            id: "paused-daily",
            prompt: {
              text: "What would make today feel a little lighter?",
              options: [
                "A quiet break",
                "Good company",
                "A walk",
                "A small plan",
              ],
              followUp: "Take it at your own pace.",
            },
            expiresAt: new Date(Date.now() + 86400000).toISOString(),
            yourAnswer: { type: "choice", value: 0 },
            responded: 2,
            revealed: true,
            choices: [
              { you: true, answer: { type: "choice", value: 0 } },
              { you: false, answer: { type: "choice", value: 1 } },
            ],
            messages: [],
            companionPaused: options.dailyPaused ?? false,
            support: {
              links: [
                {
                  label: "Support resources",
                  url: "https://support.example.invalid/help",
                },
                { label: "Unsafe URL", url: "javascript:alert(1)" },
              ],
            },
          },
        },
      });
    if (path.endsWith("/community"))
      return route.fulfill({
        json: {
          reviewer: true,
          mailConfigured: false,
          discoveryChosen: true,
          preferences: {
            ceiling: "chill",
            games: [],
            languages: ["English"],
            photoVisibility: "everyone",
            emailAlerts: false,
          },
          regulars: [
            {
              player: ai,
              plan: { mode: "takes", heat: "chill", deep: false, rounds: 8 },
              recap: { rounds: 8, games: ["takes"] },
              lastPlayedAt: new Date().toISOString(),
              dailyEnabled: options.dailyPaused ?? false,
              dailyTogether: options.dailyPaused ?? false,
            },
          ],
          scheduled: [],
          nights: [],
        },
      });
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  return { state, actions, memory };
}
async function audit(page: Page) {
  const a = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    a.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    ),
  ).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
  ).toBe(false);
  for (const modal of await page.locator(".modal-scroll").all())
    expect(
      await modal.evaluate((e) => e.scrollWidth - e.clientWidth),
    ).toBeLessThanOrEqual(1);
}
for (const theme of ["dark", "light"]) {
  for (const width of [320, 390, 1440]) {
    test(`picker and private memory work at ${width}px in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 950 });
      await page.addInitScript(
        (t) => localStorage.setItem("afterhours-theme", t),
        theme,
      );
      const m = await mock(page);
      await page.goto("/?online&intent=companion");
      const picker = page.getByRole("dialog");
      await expect(
        picker.getByRole("heading", { name: "Good company, anytime." }),
      ).toBeVisible();
      await expect(
        picker.getByRole("button", { name: /Choose your companion/ }),
      ).toBeDisabled();
      await expect(
        picker.getByRole("switch", { name: "Remember our nights" }),
      ).not.toBeChecked();
      await picker.getByRole("button", { name: /Mara AI companion/ }).click();
      await audit(page);
      await mkdir(out, { recursive: true });
      await page.screenshot({
        path: `${out}/picker-${theme}-${width}.png`,
        fullPage: true,
      });
      await picker.getByRole("button", { name: "Play with Mara" }).click();
      await expect(page.locator(".companion-selected")).toContainText("Mara");
      await page
        .getByRole("button", { name: "Create First Deal", exact: true })
        .click();
      await expect(
        page.getByRole("heading", { name: "Your room’s open." }),
      ).toBeVisible();
      expect(
        m.actions.find(
          (x) => x.path.endsWith("/companions") && x.action === "create",
        ),
      ).toMatchObject({
        companionKey: "mara",
        memoryEnabled: false,
        config: { mode: "mix", heat: "chill", rounds: 8, edition: 3 },
      });
      const row = page.locator(".lounge-roster li").filter({ hasText: "Mara" });
      await expect(row).toContainText("AI");
      await expect(row).not.toContainText("Email verified");
      await audit(page);
      await page.screenshot({
        path: `${out}/lounge-${theme}-${width}.png`,
        fullPage: true,
      });
    });
  }
}
test("memory is separately opt in, supports deleting one and forgetting all", async ({
  page,
}) => {
  const m = await mock(page);
  await page.goto("/?online&intent=companion-memory");
  await page.getByRole("button", { name: "What Mara remembers" }).click();
  const dialog = page.getByRole("dialog").last();
  await expect(
    dialog.getByRole("switch", { name: "Remember our nights" }),
  ).not.toBeChecked();
  await expect(
    dialog.getByRole("switch", { name: "Share with my other AI companions" }),
  ).toBeDisabled();
  await dialog.getByRole("switch", { name: "Remember our nights" }).click();
  await expect(
    dialog.getByRole("switch", { name: "Share with my other AI companions" }),
  ).toBeEnabled();
  await expect(
    dialog.getByRole("switch", { name: "Share with my other AI companions" }),
  ).not.toBeChecked();
  await dialog
    .getByRole("button", { name: "Forget: Prefers a gentle pace." })
    .click();
  await expect(
    dialog.getByText("Prefers a gentle pace.", { exact: true }),
  ).toHaveCount(0);
  await dialog
    .getByRole("button", { name: "Forget everything", exact: true })
    .click();
  await expect(
    dialog.getByRole("heading", { name: "Forget everything with Mara?" }),
  ).toBeVisible();
  expect(m.memory.memories).toHaveLength(1);
  await dialog.getByRole("button", { name: "Yes, forget everything" }).click();
  await expect(
    dialog.getByRole("heading", { name: "A fresh start." }),
  ).toBeVisible();
  await audit(page);
  await page.screenshot({
    path: `${out}/memory-dark-1440.png`,
    fullPage: true,
  });
});
test("canonical chat authors and quoted AI labels survive departure", async ({
  page,
}) => {
  await mock(page, { phase: "answer", departed: true });
  await page.goto(`/?online=${roomId}`);
  await page.getByRole("button", { name: /Open chat/ }).click();
  const dialog = page.getByRole("complementary", { name: "The side chat" });
  await expect(
    dialog.locator("#chat-message-old-ai-message .ai-companion-badge"),
  ).toHaveCount(1);
  await expect(
    dialog.locator(".message-quote .ai-companion-badge"),
  ).toHaveCount(1);
  await dialog
    .getByRole("button", { name: "Reply to message from Mara" })
    .click();
  await expect(
    dialog.locator(".message-reply-preview .ai-companion-badge"),
  ).toHaveCount(1);
  await audit(page);
  await page.screenshot({
    path: `${out}/departed-chat-dark-1440.png`,
    fullPage: true,
  });
});
test("queue status, host controls and guest removal request remain honest", async ({
  page,
}) => {
  const m = await mock(page, { phase: "answer", guest: true });
  m.state.companion.status = "limit";
  m.state.companion.limit = "Your daily companion budget has been reached.";
  await page.goto(`/?online=${roomId}`);
  await expect(page.getByText("Companion play limit reached.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Remove AI player", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Ask host to remove AI" }).click();
  expect(m.actions.some((x) => x.action === "request-remove")).toBe(true);
  await audit(page);
  await page.screenshot({ path: `${out}/limit-dark-1440.png`, fullPage: true });
});
test("owner usage and companion regulars do not send human nudges", async ({
  page,
}) => {
  const m = await mock(page);
  await page.goto("/?online");
  await page
    .getByRole("button", { name: /Your people/ })
    .first()
    .click();
  await page.getByRole("button", { name: "AI usage", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Companion usage", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Mock model", { exact: true })).toBeVisible();
  await audit(page);
  await page.screenshot({ path: `${out}/usage-dark-1440.png`, fullPage: true });
  await page.getByRole("button", { name: "Regulars", exact: true }).click();
  await expect(page.getByText("Your companion", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Deal again", exact: true }).click();
  expect(m.actions.some((x) => x.action === "nudge")).toBe(false);
  expect(
    m.actions.some(
      (x) => x.action === "create" && x.path.endsWith("/companions"),
    ),
  ).toBe(true);
});
test("disabled and failed catalogue leave a usable clear state", async ({
  page,
}) => {
  await mock(page, { configured: false });
  await page.goto("/?online&intent=companion");
  await expect(page.getByText(/available on this server yet/)).toBeVisible();
  await page.getByRole("button", { name: /Mara AI companion/ }).click();
  await expect(
    page.getByRole("button", { name: "Play with Mara" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "What are we playing?" }),
  ).toBeVisible();
});

for (const theme of ["dark", "light"])
  for (const width of [390, 1440]) {
    test(`companion room, memory and owner views stay usable at ${width}px in ${theme}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 950 });
      await page.addInitScript(
        (t) => localStorage.setItem("afterhours-theme", t),
        theme,
      );
      const m = await mock(page, { phase: "answer" });
      await page.goto("/?online&intent=companion-memory");
      await expect(
        page.getByRole("heading", { name: "Your AI companions." }),
      ).toBeVisible();
      await audit(page);
      await page.screenshot({
        path: `${out}/companions-${theme}-${width}.png`,
      });
      await page.getByRole("button", { name: "What Mara remembers" }).click();
      const memory = page.getByRole("dialog").last();
      await expect(
        memory.getByText("Enjoys thoughtful Would You Rather questions.", {
          exact: true,
        }),
      ).toBeVisible();
      await audit(page);
      await page.screenshot({ path: `${out}/memories-${theme}-${width}.png` });
      await memory.getByRole("button", { name: "Close", exact: true }).click();
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Close", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Your people", exact: true })
        .click();
      await page.getByRole("button", { name: "AI usage", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Companion usage", exact: true }),
      ).toBeVisible();
      await audit(page);
      await page.screenshot({ path: `${out}/usage-${theme}-${width}.png` });
      await page
        .getByRole("button", { name: "Safety review", exact: true })
        .click();
      await expect(
        page.getByRole("heading", {
          name: "AI companion feedback",
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Restrict profile", exact: true }),
      ).toHaveCount(0);
      await audit(page);
      await page.screenshot({ path: `${out}/feedback-${theme}-${width}.png` });
      await page
        .getByRole("button", { name: "Resolve AI feedback", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Resolve AI feedback", exact: true }),
      ).toHaveCount(0);
      expect(
        m.actions.some((x) => x.kind === "companion" && x.action === "resolve"),
      ).toBe(true);
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Close", exact: true })
        .click();
      m.state.companion.status = "retrying";
      m.state.companion.error =
        "The AI service took a little too long. We’ll retry shortly.";
      await page.goto(`/?online=${roomId}`);
      await expect(page.getByText("Mara lost signal for a sec…")).toBeVisible();
      await audit(page);
      await page.screenshot({
        path: `${out}/retry-${theme}-${width}.png`,
        fullPage: true,
      });
      m.state.companion.status = "limit";
      m.state.companion.limit = "Your daily companion budget has been reached.";
      m.state.revision++;
      await expect(
        page.getByText("Companion play limit reached."),
      ).toBeVisible();
      await audit(page);
      await page.screenshot({
        path: `${out}/limit-${theme}-${width}.png`,
        fullPage: true,
      });
      m.state.companion.status = "idle";
      m.state.companion.limit = null;
      m.state.companion.error = null;
      m.state.phase = "reveal";
      m.state.choices = [
        { id: me.id, answer: { type: "choice", value: 2 } },
        { id: ai.id, answer: { type: "choice", value: 3 } },
      ];
      m.state.responded = [me.id, ai.id];
      m.state.outcome = {
        agree: 2,
        disagree: 0,
        steps: [
          { value: 0, ids: [] },
          { value: 1, ids: [] },
          { value: 2, ids: [me.id] },
          { value: 3, ids: [ai.id] },
        ],
      };
      m.state.revision++;
      await expect(
        page.locator(".party-takes .ai-companion-badge").first(),
      ).toBeVisible();
      await audit(page);
      await page.screenshot({
        path: `${out}/reveal-${theme}-${width}.png`,
        fullPage: true,
      });
      m.state.phase = "finished";
      m.state.product = { version: 3 };
      m.state.revision++;
      await expect(
        page.getByRole("heading", { name: "Play on." }),
      ).toBeVisible();
      await expect(
        page.locator(".night-end-heading .ai-companion-badge"),
      ).toBeVisible();
      await audit(page);
      await page.screenshot({
        path: `${out}/finish-${theme}-${width}.png`,
        fullPage: true,
      });
    });
  }

test("a failed catalogue can retry without losing normal room setup", async ({
  page,
}) => {
  const opts = { failedCatalogue: true };
  await mock(page, opts);
  await page.goto("/?online&intent=companion");
  await expect(
    page.getByText("We couldn’t open the companion list. Try again."),
  ).toBeVisible();
  opts.failedCatalogue = false;
  await page.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /Mara AI companion/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("heading", { name: "What are we playing?" }),
  ).toBeVisible();
});

for (const width of [390, 1440])
  test(`AI invitation disclosure remains clear before sign in at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.route("**/api/auth/**", (route) =>
      route.fulfill({ json: { user: null, session: null } }),
    );
    await page.route("**/api/invitation", (route) =>
      route.fulfill({
        json: {
          host: me,
          plan: { mode: "takes", heat: "chill", rounds: 8 },
          table: { players: 2, capacity: 8, started: false, companions: [ai] },
        },
      }),
    );
    await page.goto(`/?online=${roomId}&invite=mock-invite`);
    await expect(
      page.getByRole("heading", { name: "Maya saved you a seat." }),
    ).toBeVisible();
    await expect(
      page.locator(".invite-welcome .ai-companion-badge"),
    ).toHaveCount(1);
    await expect(page.locator(".invite-welcome")).toContainText("Mara");
    await expect(page.locator(".invite-welcome")).toContainText(
      "AI character at this table",
    );
    await audit(page);
    await page.screenshot({
      path: `${out}/invitation-dark-${width}.png`,
      fullPage: true,
    });
  });

test("returning companion memory preference is accurate and can be disabled for create", async ({
  page,
}) => {
  const m = await mock(page, { savedMemoryEnabled: true });
  await page.goto("/?online&intent=companion");
  await page.getByRole("button", { name: /Mara AI companion/ }).click();
  const memory = page.getByRole("switch", { name: "Remember our nights" });
  await expect(memory).toBeChecked();
  await memory.click();
  await expect(page.getByText(/To also forget saved memories/)).toBeVisible();
  await page.getByRole("button", { name: /Ellis AI companion/ }).click();
  await expect(memory).not.toBeChecked();
  await page.getByRole("button", { name: /Mara AI companion/ }).click();
  await expect(memory).toBeChecked();
  await memory.click();
  await page.getByRole("button", { name: "Play with Mara" }).click();
  await page
    .getByRole("button", { name: "Create First Deal", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your room’s open." }),
  ).toBeVisible();
  expect(
    m.actions.find(
      (x) => x.action === "create" && x.path.endsWith("/companions"),
    ),
  ).toMatchObject({ memoryEnabled: false, companionKey: "mara" });
});

for (const theme of ["dark", "light"])
  test(`paused daily companion shows support and blocks sending on phone in ${theme}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 950 });
    await page.addInitScript(
      (t) => localStorage.setItem("afterhours-theme", t),
      theme,
    );
    const m = await mock(page, { dailyPaused: true });
    await page.goto("/?online");
    await page
      .getByRole("button", { name: "Your people", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Open Tonight’s card", exact: true })
      .click();
    await expect(
      page.getByText("This companion conversation is paused.", { exact: true }),
    ).toBeVisible();
    const support = page.getByRole("link", { name: "Support resources" });
    await expect(support).toHaveAttribute(
      "href",
      "https://support.example.invalid/help",
    );
    await expect(support).toHaveAttribute("rel", "noreferrer");
    await expect(page.getByRole("link", { name: "Unsafe URL" })).toHaveCount(0);
    await expect(
      page.getByRole("textbox", { name: "Keep talking" }),
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Send", exact: true }),
    ).toBeDisabled();
    await page
      .locator(".daily-card form")
      .evaluate((form) =>
        form.dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true }),
        ),
      );
    expect(
      m.actions.filter(
        (x) => x.path.endsWith("/daily") && x.action === "message",
      ),
    ).toHaveLength(0);
    await audit(page);
    await page.screenshot({ path: `${out}/daily-paused-${theme}-390.png` });
    await page
      .getByRole("button", { name: "Back to your people", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Deal again", exact: true }),
    ).toBeVisible();
  });
