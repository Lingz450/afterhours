import { ProfileAvatar } from "./ProfileSettings";
import type { Member } from "../lib/room-types";
import "../companions.css";

export function AICompanionBadge({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`ai-companion-badge${compact ? " ai-companion-badge-small" : ""}`}
      title="AI character"
      aria-label="AI companion"
    >
      AI
    </span>
  );
}
export function CompanionName({
  person,
  fallback = "Someone",
  you = false,
}: {
  person?: {
    name?: string;
    isCompanion?: boolean;
    companionKey?: string;
  } | null;
  fallback?: string;
  you?: boolean;
}) {
  return (
    <span className="participant-name">
      {you ? "You" : (person?.name ?? fallback)}
      {person?.isCompanion && <AICompanionBadge />}
    </span>
  );
}
export function ParticipantAvatar({
  person,
  size = 34,
}: {
  person?: Partial<Member> | null;
  size?: number;
}) {
  return (
    <span className="participant-avatar" style={{ width: size, height: size }}>
      <ProfileAvatar
        profile={{
          avatar: person?.avatar ?? 0,
          color: person?.color ?? 0,
          photo: person?.photo,
        }}
        size={size}
      />
      {person?.isCompanion && <AICompanionBadge compact />}
    </span>
  );
}
