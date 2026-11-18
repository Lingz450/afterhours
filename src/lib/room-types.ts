import type { GameId, Heat, Kind } from "../data/prompts";
import type { Session } from "./game";

export interface PublicTable {
  players: string[];
  game: GameId;
  heat: Heat;
  round: number;
  rounds: number;
  finished: boolean;
  prompt: { kind: Kind; text: string; options?: [string, string] } | null;
}
export interface ChatMessage {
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
}
export interface Member {
  id: string;
  name: string;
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
          kind: p.kind,
          text: p.text,
          ...(p.options ? { options: p.options } : {}),
        }
      : null,
  };
}
