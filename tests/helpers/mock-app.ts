import type { Page } from "@playwright/test";

/** Shared mocks for UI tests: a signed-in account and a room with any number of players. */
export const roomId = "00000000-0000-4000-8000-000000000009";
const names = ["Maya", "Ada", "Tayo", "Bea", "Kofi", "Lena", "Omar", "Ines"];
export const person = (index: number) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  name: names[index] ?? `Player ${index + 1}`,
  bio: index === 0 ? "Here for the stories." : "",
  avatar: index % 6,
  color: index % 6,
});
export const me = person(0);

export async function signedIn(
  page: Page,
  profile: Record<string, unknown> = me,
  slow = 0,
) {
  await page.route("**/api/auth/**", async (route) => {
    if (slow) await new Promise((r) => setTimeout(r, slow));
    return route.fulfill({
      json: new URL(route.request().url()).pathname.endsWith("/token")
        ? { token: "ui.only.fake-token" }
        : {
            user: { id: "ui-only", name: String(profile.name), email: "maya@example.invalid", emailVerified: true },
            session: { id: "s", userId: "ui-only", token: "s", expiresAt: new Date(Date.now() + 86400000).toISOString() },
          },
    });
  });
}

export async function signedOut(page: Page) {
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({ json: null }),
  );
}

export type MockOptions = {
  game?: string;
  phase?: string;
  members?: number;
  /** Which seat you are in (0 is the host's seat). */
  you?: number;
  host?: boolean;
  profile?: Record<string, unknown>;
  discoverable?: boolean;
  invite?: string;
  extra?: Record<string, unknown>;
  prompt?: { text: string; options?: string[] };
  /**
   * Decide how the room route answers one request. Return "abort" for a request
   * that never reaches the server, { status, json } for a server answer, or
   * nothing to answer normally with the room.
   */
  respond?: (
    body: { action?: string; invite?: string; [key: string]: unknown },
    state: any,
  ) => "abort" | { status: number; json: unknown } | void;
};

const four = ["Quietly, in daily habits", "Out loud, in words", "With small gifts", "In long hugs"];
export const prompts: Record<string, { text: string; options?: string[] }> = {
  truth: { text: "What’s a red flag you once convinced yourself was charming?" },
  never: { text: "Never have I ever sent a text to the wrong person." },
  likely: { text: "Who is most likely to cry at a wedding?" },
  rather: { text: "Fly anywhere or be invisible", options: ["Fly anywhere", "Turn invisible"] },
  lies: { text: "Two truths. One convincing lie.", options: ["I can juggle.", "I met a president.", "I have a twin."] },
  knowme: { text: "What would I pick for an unexpected free afternoon?", options: four },
  together: { text: "We get one free evening. Where are we going?", options: four },
  bothsides: { text: "In your case, affection usually shows up…", options: four },
  takes: { text: "Cereal is a perfectly good dinner.", options: ["Strongly agree", "Lean agree", "Lean disagree", "Strongly disagree"] },
  meld: { text: "A word for a perfect Sunday.", options: [] },
  whosaid: { text: "My most useless talent is…", options: [] },
  rank: { text: "Rank these weekend plans from best to worst.", options: ["Lazy brunch", "Long countryside walk", "Film marathon", "Trying a new restaurant"] },
};

const community = {
  discoverable: true,
  preferences: { ceiling: "bold", games: [], languages: ["en"], photoVisibility: "everyone", emailAlerts: false },
  discoveryChosen: true,
  reviewer: false,
  mailConfigured: false,
  regulars: [
    {
      player: person(1),
      plan: { mode: "mix", heat: "chill", deep: false, rounds: 8, edition: 3, preset: "first-deal" },
      recap: { rounds: 8, games: ["truth", "never"], matches: 3, together: 1, correct: 2, guesses: 3 },
      lastPlayedAt: new Date(Date.now() - 86400000).toISOString(),
      dailyEnabled: true,
      dailyTogether: true,
    },
  ],
  scheduled: [],
  nights: [],
};

export async function mockRoom(page: Page, o: MockOptions = {}) {
  const game = o.game ?? "knowme";
  const count = o.members ?? 2;
  const seat = o.you ?? 0;
  const profile = o.profile ?? (seat === 0 ? me : person(seat));
  const members = Array.from({ length: count }, (_, i) => ({
    ...(i === seat ? profile : i === 0 ? me : person(i)),
    online: true,
  }));
  const state: any = {
    id: roomId, revision: 1, hostId: o.host === false ? members[1].id : members[0].id, you: members[seat].id,
    members,
    mode: game, heat: "bold", deep: false, round: o.phase === "finished" ? 16 : 3, rounds: 16, game,
    phase: o.phase ?? "answer", turnId: members[1]?.id ?? members[0].id,
    prompt: o.phase === "finished" || o.phase === "waiting" ? null : { id: "c", kind: game, followUp: "What’s the story behind that?", ...(o.prompt ?? prompts[game]) },
    exhausted: false, complete: false, responded: [], yourAnswer: null,
    choices: [], outcome: null, messages: [], typing: [],
    ...o.extra,
  };
  await signedIn(page, profile);
  await page.route("**/api/online/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/account"))
      return route.fulfill({ json: { ok: true, profile, adultConfirmed: true } });
    if (path.endsWith("/discovery"))
      return route.fulfill({
        json: {
          ok: true, discoverable: o.discoverable ?? true, busy: false, activeRoomId: null, discoveryChosen: true,
          requests: [
            { id: "r1", direction: "incoming", status: "pending", player: person(2), config: { mode: "mix", heat: "chill", rounds: 8, deep: false, opener: "Tell me about your week." }, createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 3600000).toISOString(), roomId: null },
          ],
          blocked: [person(3)],
        },
      });
    if (path.endsWith("/players"))
      return route.fulfill({
        json: {
          players: [
            { ...person(1), online: true, busy: false },
            { ...person(2), bio: "One more round?", online: false, busy: false },
          ],
          hasMore: false,
        },
      });
    if (path.endsWith("/community")) return route.fulfill({ json: community });
    if (path.endsWith("/daily"))
      return route.fulfill({
        json: {
          card: {
            id: "d1", prompt: { text: "A small thing that would make tomorrow better?", options: ["More sleep", "A long walk", "Good news", "A slow breakfast"], followUp: "Tell them why." },
            expiresAt: new Date(Date.now() + 86400000).toISOString(), yourAnswer: { type: "choice", value: 1 }, responded: 2, revealed: true,
            choices: [{ you: true, answer: { type: "choice", value: 1 } }, { you: false, answer: { type: "choice", value: 3 } }],
            messages: [{ id: "m1", you: false, text: "A slow breakfast, always.", time: "now" }],
            recent: [{ id: "d1", day: new Date().toISOString() }, { id: "d0", day: new Date(Date.now() - 86400000).toISOString() }],
          },
        },
      });
    if (o.respond && path.endsWith("/room")) {
      const answer = o.respond(route.request().postDataJSON() ?? {}, state);
      if (answer === "abort") return route.abort("internetdisconnected");
      if (answer) return route.fulfill({ status: answer.status, json: answer.json });
    }
    return route.fulfill({ json: { ok: true, room: state } });
  });
  await page.goto(
    `/?online=${roomId}${o.invite ? `&invite=${o.invite}` : ""}`,
  );
  return state;
}

/** The signed-in account's own profile, for pages that are not inside a room. */
export async function mockAccountApi(page: Page, profile: Record<string, unknown>) {
  await page.route("**/api/online/account", (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON();
      return route.fulfill({ json: { ok: true, profile: { ...profile, ...body, id: profile.id } } });
    }
    return route.fulfill({ json: { ok: true, profile, adultConfirmed: true } });
  });
}
// A one-pixel JPEG: the right shape for a profile photo.
export const tinyPhoto =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

/** A small, real JPEG profile photo (an orange cat-like blob), drawn in the browser. */
export async function makePhoto(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const c = canvas.getContext("2d")!;
    const sky = c.createLinearGradient(0, 0, 0, 96);
    sky.addColorStop(0, "#5a7fa8");
    sky.addColorStop(1, "#d8c7a6");
    c.fillStyle = sky;
    c.fillRect(0, 0, 96, 96);
    c.fillStyle = "#e08a3c";
    c.beginPath();
    c.arc(48, 56, 30, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(24, 38); c.lineTo(28, 14); c.lineTo(44, 30); c.fill();
    c.beginPath();
    c.moveTo(72, 38); c.lineTo(68, 14); c.lineTo(52, 30); c.fill();
    c.fillStyle = "#2a1d16";
    c.beginPath(); c.arc(38, 54, 3.5, 0, 7); c.arc(58, 54, 3.5, 0, 7); c.fill();
    return canvas.toDataURL("image/jpeg", 0.8);
  });
}
