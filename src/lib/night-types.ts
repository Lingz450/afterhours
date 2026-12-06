import type { Heat, Mode } from "../data/prompts";
import type { OnlineAnswer } from "./use-online-room";
export interface NightRecap {
  rounds: number;
  games: string[];
  matches: number;
  together: number;
  correct: number;
  guesses: number;
  /** Mind Meld rounds played, and how many ended with a matching word. */
  melds?: number;
  meldMatches?: number;
}
export interface NightProduct {
  revealAt?: number | null;
  revealKind?: "choices" | "reflections" | null;
  version: number;
  nightId: string;
  preset: string;
  warmup: boolean;
  ready: string[];
  recap: NightRecap | null;
  rematchYours: boolean;
  rematchMode?: Mode;
  rematchRoomId: string | null;
  followUp: boolean;
  moodProposal: {
    id: string;
    heat: Heat;
    deep: boolean;
    voted: boolean;
  } | null;
  moodNotice: string | null;
  storyRequest: { id: string; round: number; from?: string } | null;
}
export interface NightPlan {
  mode: Mode;
  heat: Heat;
  deep: boolean;
  rounds: number;
  edition?: number;
  preset?: "first-deal" | "custom";
  warmup?: boolean;
}
export interface PlayPreferences {
  ceiling: Heat;
  games: string[];
  languages: string[];
  photoVisibility: "everyone" | "played";
  emailAlerts: boolean;
}
export interface DailyState {
  companionPaused?: boolean;
  support?: { links?: { label: string; url: string }[] } | null;
  recent?: { id: string; day: string }[];
  id: string;
  prompt: { text: string; options: string[]; followUp: string };
  expiresAt: string;
  yourAnswer: OnlineAnswer | null;
  responded: number;
  revealed: boolean;
  choices: { you: boolean; answer: OnlineAnswer }[];
  messages: { id: string; you: boolean; text: string; time: string }[];
}
