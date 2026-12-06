import type { GameId, Heat, Kind } from "../data/prompts";
import type { Session } from "./game";

export interface PublicTable {
  players: string[];
  game: GameId | "lastcall";
  heat: Heat;
  round: number;
  rounds: number;
  finished: boolean;
  prompt: {
    id?: string;
    kind: Kind | GameId | "lastcall";
    text: string;
    options?: string[];
  } | null;
}
export interface MessageQuote {
  isCompanion?: boolean;
  companionKey?: string;
  id: string;
  authorId?: string;
  author: string;
  type: "text" | "voice" | "card";
  text: string;
  duration?: number;
  round?: number;
}
export type ChatPayload = (
  | { type: "text"; text: string }
  | { type: "voice"; data: ArrayBuffer; mime: string; duration: number }
) & { replyToId?: string; replyToCardId?: string; mentionIds?: string[] };
export interface ChatMessage {
  authorIsCompanion?: boolean;
  authorCompanionKey?: string;
  reply?: MessageQuote;
  mentions?: {
    id: string;
    name: string;
    isCompanion?: boolean;
    companionKey?: string;
  }[];
  audioError?: string;
  authorAvatar?: number;
  authorColor?: number;
  id: string;
  clientMessageId: string;
  authorId: string;
  author: string;
  time: number;
  round: number;
  type: "text" | "voice";
  text?: string;
  data?: ArrayBuffer;
  mime?: string;
  duration?: number;
  bytes?: number;
}
export interface Member {
  isCompanion?: boolean;
  companionKey?: string;
  id: string;
  name: string;
  photo?: string | null;
  avatar?: number;
  color?: number;
  bio?: string;
}
export interface RoomReply {
  ok: boolean;
  error?: string;
  state?: PublicTable;
  messages?: ChatMessage[];
  members?: Member[];
  message?: ChatMessage;
}
export function publicTable(session: Session): PublicTable {
  const p = session.current.revealed ? session.current.prompt : null;
  return {
    players: session.config.players,
    game: session.current.game,
    heat: session.config.heat,
    round: session.round + 1,
    rounds: session.config.rounds,
    finished: session.finished,
    prompt: p
      ? {
          id: p.id,
          kind: p.kind,
          text: p.text,
          ...(p.options ? { options: p.options } : {}),
        }
      : null,
  };
}
