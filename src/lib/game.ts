import {
  games,
  heatRank,
  prompts,
  type GameId,
  type Heat,
  type Kind,
  type Mode,
  type Prompt,
} from "../data/prompts";

export interface Config {
  players: string[];
  mode: Mode;
  heat: Heat;
  rounds: number;
  timer: boolean;
  includeCustom: boolean;
  deep: boolean;
}
export interface Round {
  game: GameId;
  prompt: Prompt | null;
  revealed: boolean;
}
export interface Session {
  id: string;
  config: Config;
  order: GameId[];
  round: number;
  completed: number;
  skipped: number;
  used: string[];
  current: Round;
  finished: boolean;
  exhausted?: boolean;
}

export const defaultConfig: Config = {
  players: [],
  mode: "mix",
  heat: "afterdark",
  rounds: 8,
  timer: false,
  includeCustom: true,
  deep: false,
};

export function shuffle<T>(items: T[], random = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pickPrompt(
  kind: Kind,
  heat: Heat,
  used: string[],
  custom: Prompt[] = [],
  random = Math.random,
  deep = false,
): Prompt | null {
  const all = [...prompts, ...custom];
  const usedIds = new Set(used);
  const usedTexts = new Set(
    all.filter((p) => usedIds.has(p.id)).map(fingerprint),
  );
  const candidates = all.filter(
    (p) =>
      p.kind === kind &&
      heatRank[p.heat] <= heatRank[heat] &&
      !usedIds.has(p.id) &&
      !usedTexts.has(fingerprint(p)) &&
      (!deep || p.deep || p.spicy),
  );
  // Prefer the selected intensity while retaining gentler cards for pacing.
  const preferred = candidates.filter((p) => p.heat === heat);
  const adult = candidates.filter((p) => p.adult);
  const spicy = candidates.filter((p) => heat === "afterdark" && p.spicy);
  const pool = spicy.length
    ? spicy
    : heat === "afterdark" && adult.length && random() < 0.85
      ? adult
      : preferred.length && random() < 0.7
        ? preferred
        : candidates;
  return pool.length ? pool[Math.floor(random() * pool.length)] : null;
}

export function fingerprint(p: Prompt): string {
  return (p.options ? p.options.join(" / ") : p.text)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

export function hasUnseen(
  game: GameId,
  config: Config,
  used: string[],
  custom: Prompt[],
): boolean {
  if (!["truth", "never", "likely", "rather"].includes(game)) return false;
  const available = config.includeCustom ? custom : [];
  const kinds: Kind[] = game === "truth" ? ["truth", "dare"] : [game as Kind];
  return kinds.some(
    (kind) =>
      pickPrompt(kind, config.heat, used, available, () => 0, config.deep) !==
      null,
  );
}

function prepareRound(
  game: GameId,
  config: Config,
  used: string[],
  custom: Prompt[],
): { current: Round; used: string[] } {
  const prompt =
    game === "truth"
      ? null
      : pickPrompt(
          game as Kind,
          config.heat,
          used,
          config.includeCustom ? custom : [],
          Math.random,
          config.deep,
        );
  return {
    current: { game, prompt, revealed: false },
    used: prompt ? [...used, prompt.id] : used,
  };
}

export function createSession(
  config: Config,
  custom: Prompt[] = [],
  history: string[] = [],
): Session {
  const problem = validatePlayers(config.players, config.mode);
  if (problem) throw new Error(problem);
  const allowed = games
    .filter((g) => g.min <= config.players.length)
    .map((g) => g.id);
  const available = allowed.filter((game) =>
    hasUnseen(game, config, history, custom),
  );
  const order: GameId[] = [];
  while (order.length < config.rounds)
    order.push(
      ...(config.mode === "mix"
        ? shuffle(available.length ? available : allowed)
        : [config.mode]),
    );
  order.length = config.rounds;
  const first = prepareRound(order[0], config, history, custom);
  const exhausted = !hasUnseen(order[0], config, history, custom);
  return {
    id: crypto.randomUUID(),
    config,
    order,
    round: 0,
    completed: 0,
    skipped: 0,
    finished: exhausted,
    exhausted,
    ...first,
  };
}

export function revealRound(
  session: Session,
  kind?: "truth" | "dare",
  custom: Prompt[] = [],
): Session {
  if (session.current.revealed) return session;
  const prompt = kind
    ? pickPrompt(
        kind,
        session.config.heat,
        session.used,
        session.config.includeCustom ? custom : [],
        Math.random,
        session.config.deep,
      )
    : session.current.prompt;
  if (!prompt) return { ...session, finished: true, exhausted: true };
  return {
    ...session,
    used: session.used.includes(prompt.id)
      ? session.used
      : [...session.used, prompt.id],
    current: { ...session.current, prompt, revealed: true },
  };
}

export function advanceSession(
  session: Session,
  skipped = false,
  custom: Prompt[] = [],
): Session {
  const updated = {
    ...session,
    completed: session.completed + (skipped ? 0 : 1),
    skipped: session.skipped + (skipped ? 1 : 0),
  };
  if (session.round + 1 >= session.config.rounds)
    return { ...updated, finished: true };
  const round = session.round + 1;
  const order = [...session.order];
  if (!hasUnseen(order[round], session.config, session.used, custom)) {
    const alternate =
      session.config.mode === "mix"
        ? games.find(
            (g) =>
              g.min <= session.config.players.length &&
              hasUnseen(g.id, session.config, session.used, custom),
          )
        : undefined;
    if (!alternate) return { ...updated, finished: true, exhausted: true };
    order[round] = alternate.id;
  }
  return {
    ...updated,
    order,
    round,
    ...prepareRound(order[round], session.config, session.used, custom),
  };
}

export function validatePlayers(players: string[], _mode: Mode): string | null {
  const clean = players.map((p) => p.trim()).filter(Boolean);
  const minimum = 2;
  if (clean.length < minimum)
    return `Add at least ${minimum} players for this game.`;
  if (clean.length > 12) return "There is room for up to 12 players.";
  if (clean.some((p) => p.length > 20))
    return "Keep player names to 20 characters.";
  if (new Set(clean.map((p) => p.toLowerCase())).size !== clean.length)
    return "Give everyone a different name so turns are clear.";
  return null;
}

export function voteResults(
  votes: (string | null)[],
): { value: string; count: number }[] {
  const counts = new Map<string, number>();
  votes.forEach((v) => {
    if (v !== null) counts.set(v, (counts.get(v) ?? 0) + 1);
  });
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}
