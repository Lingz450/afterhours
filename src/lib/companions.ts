import type { Member } from "./room-types";
import { onlineRequest } from "./account";
export interface CompanionPersona {
  key: string;
  name: string;
  bio: string;
  age: number;
  avatar: number;
  color: number;
  bestAt: string[];
  flirtLevel: number;
}
export interface CompanionRelationship {
  companionKey?: string;
  companion_key?: string;
  key?: string;
  name?: string;
  profileId?: string;
  memoryEnabled?: boolean;
  shareAcrossCompanions?: boolean;
  blocked?: boolean;
  nightsPlayed?: number;
  lastPlayed?: string;
}
export interface CompanionCatalogue {
  enabled: boolean;
  configured: boolean;
  personas: CompanionPersona[];
  relationships: CompanionRelationship[];
}
export interface CompanionRoomState {
  key: string;
  profileId: string;
  status:
    | "idle"
    | "thinking"
    | "typing"
    | "retrying"
    | "limit"
    | "paused"
    | "leaving";
  error?: string | null;
  retryAt?: number | string | null;
  limit?: string | null;
  warmup?: boolean;
  keepOnJoin?: boolean;
  removeRequested?: boolean;
  support?: {
    title?: string;
    message?: string;
    links?: { label: string; url: string }[];
  } | null;
}
export type CompanionPerson = Pick<
  Member,
  "name" | "isCompanion" | "companionKey"
>;
export const companionCatalogue = (): Promise<CompanionCatalogue> =>
  onlineRequest("/api/online/companions");
export const companionAction = (action: string, input: object = {}) =>
  onlineRequest("/api/online/companions", { action, ...input });
export const relationshipKey = (r: CompanionRelationship) =>
  r.companionKey ?? r.companion_key ?? r.key ?? "";
