import { games, type Prompt } from "../data/prompts";
import type { Config, Session } from "./game";

const PREFIX = "afterhours:v1:";
export function readLocal<T>(
  key: string,
  fallback: T,
  validate?: (value: unknown) => boolean,
): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    const value: unknown = JSON.parse(raw);
    return !validate || validate(value) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
}
export function writeLocal(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function isPrompt(value: unknown): value is Prompt {
  if (!value || typeof value !== "object") return false;
  const p = value as Prompt;
  return (
    typeof p.id === "string" &&
    ["truth", "dare", "never", "likely", "rather"].includes(p.kind) &&
    ["chill", "bold", "afterdark"].includes(p.heat) &&
    typeof p.text === "string" &&
    p.text.length <= 500 &&
    (p.kind !== "rather" ||
      (Array.isArray(p.options) &&
        p.options.length === 2 &&
        p.options.every((s) => typeof s === "string" && s.length <= 240)))
  );
}
export const isPromptList = (value: unknown): boolean =>
  Array.isArray(value) && value.every(isPrompt);
export function isConfig(value: unknown): value is Config {
  if (!value || typeof value !== "object") return false;
  const c = value as Config;
  return (
    Array.isArray(c.players) &&
    c.players.length <= 12 &&
    c.players.every(
      (p) => typeof p === "string" && p.trim().length > 0 && p.length <= 20,
    ) &&
    ["mix", ...games.map((g) => g.id)].includes(c.mode) &&
    ["chill", "bold", "afterdark"].includes(c.heat) &&
    [8, 16, 24].includes(c.rounds) &&
    typeof c.timer === "boolean" &&
    typeof c.includeCustom === "boolean" &&
    typeof c.deep === "boolean"
  );
}
export function isSession(value: unknown): value is Session {
  if (!value || typeof value !== "object") return false;
  const s = value as Session;
  return (
    typeof s.id === "string" &&
    isConfig(s.config) &&
    s.config.players.length >= 2 &&
    Array.isArray(s.order) &&
    s.order.length === s.config.rounds &&
    s.order.every((g) => games.some((x) => x.id === g)) &&
    Number.isInteger(s.round) &&
    s.round >= 0 &&
    s.round < s.order.length &&
    Number.isInteger(s.completed) &&
    Number.isInteger(s.skipped) &&
    Array.isArray(s.used) &&
    s.used.every((id) => typeof id === "string") &&
    typeof s.finished === "boolean" &&
    !!s.current &&
    s.current.game === s.order[s.round] &&
    typeof s.current.revealed === "boolean" &&
    (s.current.prompt === null || isPrompt(s.current.prompt))
  );
}
