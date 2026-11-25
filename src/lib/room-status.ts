/**
 * What is wrong in a room, in plain words, and the one thing to do about it.
 *
 * Everything here is pure: the room hook feeds in what it knows (the last
 * failure, whether the device is online, who is seated and who is away) and
 * gets back a message. Nothing here talks to the network or the screen.
 */

export type ProblemKind =
  /** The device could not reach Afterhours (no signal, a timeout). */
  | "network"
  /** Afterhours answered with a server error. */
  | "server"
  /** The sign-in has ended and has to be refreshed. */
  | "signin"
  /** This player is not seated in the room (left, removed). */
  | "not_member"
  /** The room needs its invite link to be joined. */
  | "invite"
  | "full"
  | "closed"
  | "expired"
  /** The room does not exist, or this player cannot open it. */
  | "unavailable"
  /** This copy of the site is older than the table. */
  | "reload"
  /** Anything else the server explained in its own words. */
  | "other";

export interface RoomProblem {
  kind: ProblemKind;
  /** The server's own wording, kept for the "other" kind only. */
  message: string;
  status?: number;
}

type Failure = {
  status?: number;
  code?: string;
  network?: boolean;
  message?: string;
};

/** Turns whatever a request threw into one of the problems above. */
export function classifyProblem(error: unknown): RoomProblem {
  const e = (typeof error === "object" && error ? error : {}) as Failure;
  const message = typeof e.message === "string" ? e.message : "";
  const status = e.status;
  const make = (kind: ProblemKind): RoomProblem => ({
    kind,
    message,
    ...(status ? { status } : {}),
  });
  if (e.network) return make("network");
  switch (e.code) {
    case "not_member":
      return make("not_member");
    case "invite_required":
      return make("invite");
    case "room_full":
      return make("full");
    case "room_closed":
      return make("closed");
    case "room_expired":
      return make("expired");
    case "room_unavailable":
      return make("unavailable");
    case "reload_needed":
      return make("reload");
    case "signin_needed":
      return make("signin");
  }
  // Answers from a server that does not send codes yet.
  if (/not a member/i.test(message)) return make("not_member");
  if (/room has closed/i.test(message)) return make("closed");
  if (status === 401) return make("signin");
  if (status === undefined || status >= 500) return make("server");
  return make("other");
}

/** Problems that will not fix themselves: stop asking and say what to do. */
export const isFatal = (kind: ProblemKind) =>
  [
    "not_member",
    "invite",
    "full",
    "closed",
    "expired",
    "unavailable",
    "reload",
    "signin",
  ].includes(kind);

/**
 * How long to wait before asking again. Quick while things work, slower with
 * each failure so a bad connection is not hammered, and never longer than a
 * quarter of a minute so coming back is noticed.
 */
export function retryDelay(failures: number, hidden: boolean, jitter = 0.5) {
  if (failures <= 0) return hidden ? 5000 : 1400;
  const base = Math.min(15000, 1000 * 2 ** Math.min(failures - 1, 4));
  return Math.round(base * (0.85 + jitter * 0.3));
}

/** A single bad answer is a blip. Two in a row, or no signal at all, is not. */
export const TROUBLE_AFTER = 2;

export type NoticeAction =
  | "reconnect"
  | "rejoin"
  | "reload"
  | "newRoom"
  | "find"
  | "home";

export interface RoomNotice {
  /** Stable name, used for tests and for keying the element. */
  id: string;
  /** "info" is for things that mend themselves; "attention" needs the player. */
  tone: "info" | "attention";
  title: string;
  detail?: string;
  action?: { kind: NoticeAction; label: string };
  /** A quieter second choice, such as heading home. */
  secondary?: { kind: NoticeAction; label: string };
}

export interface NoticeInput {
  /** What the browser says about the device's connection. */
  browserOnline: boolean;
  /** The failure behind the current trouble, if there is one. */
  problem: RoomProblem | null;
  /** The player has the invite link, so seating again is possible. */
  hasInvite: boolean;
  /** The player is the host (used for the closed-room wording). */
  isHost?: boolean;
}

/**
 * The message for a problem with this player's own connection or seat, or null
 * when everything is fine. Order matters: a device with no signal explains
 * itself before anything else can.
 */
export function connectionNotice(input: NoticeInput): RoomNotice | null {
  const { browserOnline, problem, hasInvite } = input;
  if (!browserOnline)
    return {
      id: "offline",
      tone: "info",
      title: "You’re offline.",
      detail: "We’ll reconnect when your connection is back.",
    };
  if (!problem) return null;
  switch (problem.kind) {
    case "network":
      return {
        id: "network",
        tone: "info",
        title: "We’re having trouble reaching Afterhours.",
        detail: "This is usually your connection. Trying again…",
        action: { kind: "reconnect", label: "Try now" },
      };
    case "server":
      return {
        id: "server",
        tone: "info",
        title: "We can’t reach Afterhours right now.",
        detail: "Trying again…",
        action: { kind: "reconnect", label: "Try now" },
      };
    case "signin":
      return {
        id: "signin",
        tone: "attention",
        title: "Your sign-in needs a refresh.",
        detail: "Reload to sign in again. You’ll come straight back to this table.",
        action: { kind: "reload", label: "Reload" },
      };
    case "not_member":
      return hasInvite
        ? {
            id: "not-member",
            tone: "attention",
            title: "You’re no longer at this table.",
            detail: "Your invite link can take you back to a seat, if one’s free.",
            action: { kind: "rejoin", label: "Take a seat again" },
            secondary: { kind: "home", label: "Back to home" },
          }
        : {
            id: "not-member",
            tone: "attention",
            title: "You’re no longer at this table.",
            detail:
              "Ask the host to send the invite link again, or find someone else to play with.",
            action: { kind: "find", label: "Find players" },
            secondary: { kind: "home", label: "Back to home" },
          };
    case "invite":
      return {
        id: "invite",
        tone: "attention",
        title: "This room needs its invite link.",
        detail:
          "Ask the host to send it again, or find someone else to play with.",
        action: { kind: "find", label: "Find players" },
        secondary: { kind: "home", label: "Back to home" },
      };
    case "full":
      return {
        id: "full",
        tone: "attention",
        title: "This table has no free seats.",
        detail: "Ask the host to make room, or set up a table of your own.",
        action: { kind: "newRoom", label: "Start a new room" },
        secondary: { kind: "home", label: "Back to home" },
      };
    case "closed":
      return {
        id: "closed",
        tone: "attention",
        title: input.isHost ? "This room is closed." : "The host closed this room.",
        detail: "That’s the end of this table. Start a new room to keep playing.",
        action: { kind: "newRoom", label: "Start a new room" },
        secondary: { kind: "home", label: "Back to home" },
      };
    case "expired":
      return {
        id: "expired",
        tone: "attention",
        title: "This room has expired.",
        detail:
          "Rooms close after 30 minutes with no one in them. Start a new room to keep playing.",
        action: { kind: "newRoom", label: "Start a new room" },
        secondary: { kind: "home", label: "Back to home" },
      };
    case "unavailable":
      return {
        id: "unavailable",
        tone: "attention",
        title: "This room isn’t available.",
        detail: "The link may be old. Ask your friend for a new one.",
        action: { kind: "home", label: "Back to home" },
      };
    case "reload":
      return {
        id: "reload",
        tone: "attention",
        title: "Afterhours has just been updated.",
        detail: "Reload to join this table. Your seat is saved.",
        action: { kind: "reload", label: "Reload" },
      };
    default:
      return {
        id: "other",
        tone: "info",
        title: problem.message || "That didn’t go through.",
        detail: "Give it a moment and try again.",
        action: { kind: "reconnect", label: "Try again" },
      };
  }
}

export interface PresenceMember {
  id: string;
  name: string;
  online: boolean;
  /** The player chose to leave but their seat is kept (a two-player table). */
  left?: boolean;
}
export interface Departed {
  id: string;
  name: string;
  /** The round that was on the table when they went. */
  round: number;
  wasHost: boolean;
}
export interface PresenceInput {
  you: string;
  hostId: string;
  members: PresenceMember[];
  /** Players whose seats were given up since you sat down. */
  departed: Departed[];
  /** The round on the table now, so old goodbyes can fade. */
  round: number;
  /** Players who have been away for a while (see AWAY_FOR_A_WHILE). */
  longAway?: string[];
}

export interface PresenceNotice {
  id: "left" | "away";
  /** A short form for the line beside the connection indicator. */
  chip: string;
  /** The full sentence for the top of the room and the waiting screens. */
  title: string;
  detail?: string;
  /** The host can pass this round, since someone has been gone a while. */
  canPass: boolean;
  names: string[];
}

/** After this long without a sign of life, the host is offered a way to carry on. */
export const AWAY_FOR_A_WHILE = 45000;

const list = (names: string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : names.length === 2
      ? `${names[0]} and ${names[1]}`
      : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** What to tell this player about the people they are playing with. */
export function presenceNotice(input: PresenceInput): PresenceNotice | null {
  const others = input.members.filter((m) => m.id !== input.you);
  const gone = [
    ...input.departed
      .filter((d) => d.round >= input.round && !others.some((m) => m.id === d.id))
      .map((d) => ({ name: d.name, wasHost: d.wasHost })),
    ...others
      .filter((m) => m.left)
      .map((m) => ({ name: m.name, wasHost: m.id === input.hostId })),
  ];
  if (gone.length) {
    const names = gone.map((g) => g.name);
    const alone = others.filter((m) => !m.left).length === 0;
    return {
      id: "left",
      chip: `${list(names)} left`,
      title: `${list(names)} left the room.`,
      detail: alone
        ? "You can wait here, or head home. If they come back, the game picks up where it was."
        : gone.some((g) => g.wasHost) && input.hostId === input.you
          ? "You’re hosting now."
          : undefined,
      canPass: false,
      names,
    };
  }
  const away = others.filter((m) => !m.online);
  if (!away.length) return null;
  const names = away.map((m) => m.name);
  const long = (input.longAway ?? []).some((id) =>
    away.some((m) => m.id === id),
  );
  return {
    id: "away",
    chip: `${list(names)} ${names.length > 1 ? "are" : "is"} away`,
    title: `${list(names)} ${names.length > 1 ? "are" : "is"} away.`,
    detail: "They may have lost signal, so the game waits for them.",
    canPass: long && input.hostId === input.you,
    names,
  };
}
