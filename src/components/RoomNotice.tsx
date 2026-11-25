import {
  DoorClosed,
  Info,
  RefreshCw,
  ServerOff,
  UserRoundX,
  WifiOff,
} from "lucide-react";
import type {
  NoticeAction,
  PresenceNotice,
  RoomNotice as Notice,
} from "../lib/room-status";
import "../room-notices.css";

const icons: Record<string, typeof Info> = {
  offline: WifiOff,
  network: WifiOff,
  server: ServerOff,
  signin: RefreshCw,
  reload: RefreshCw,
  closed: DoorClosed,
  expired: DoorClosed,
  "not-member": UserRoundX,
  invite: UserRoundX,
  full: UserRoundX,
  unavailable: UserRoundX,
};

/**
 * One calm message about this player's own connection or seat, with the single
 * thing to do about it. Messages that mend themselves ("You're offline") have
 * no button; the rest have one main choice and a quieter way home.
 */
export function ConnectionNotice({
  notice,
  onAction,
  variant = "banner",
}: {
  notice: Notice;
  onAction: (kind: NoticeAction) => void;
  /** "page" is the whole-screen version, for a room that never opened. */
  variant?: "banner" | "page";
}) {
  const Icon = icons[notice.id] ?? Info;
  const Heading = variant === "page" ? "h1" : "p";
  return (
    <div
      className={`room-notice room-notice--${notice.tone} room-notice--${variant}`}
      role={notice.tone === "attention" ? "alert" : "status"}
      aria-live={notice.tone === "attention" ? "assertive" : "polite"}
      data-notice={notice.id}
    >
      <span className="room-notice__icon" aria-hidden="true">
        <Icon size={variant === "page" ? 26 : 18} />
      </span>
      <div className="room-notice__copy">
        <Heading className="room-notice__title">{notice.title}</Heading>
        {notice.detail && (
          <p className="room-notice__detail">{notice.detail}</p>
        )}
      </div>
      {(notice.action || notice.secondary) && (
        <div className="room-notice__actions">
          {notice.action && (
            <button
              className="room-notice__button"
              onClick={() => onAction(notice.action!.kind)}
            >
              {notice.action.label}
            </button>
          )}
          {notice.secondary && (
            <button
              className="room-notice__link"
              onClick={() => onAction(notice.secondary!.kind)}
            >
              {notice.secondary.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** A small line under the toolbar: who is away or has left. */
export function PresenceLine({ presence }: { presence: PresenceNotice }) {
  return (
    <p
      className={`room-presence-line room-presence-line--${presence.id}`}
      role="status"
      data-presence={presence.id}
    >
      <i aria-hidden="true" />
      {presence.chip}
    </p>
  );
}

/**
 * On the screens where the round is waiting for someone: who it is waiting
 * for, in a full sentence. After a while the host can carry on without them;
 * their seat stays theirs.
 */
export function PresenceNote({
  presence,
  onPass,
  pending,
}: {
  presence: PresenceNotice;
  onPass?: () => void;
  pending?: boolean;
}) {
  return (
    <div
      className="room-presence-note"
      role="status"
      data-presence-note={presence.id}
    >
      <div>
        <strong>{presence.title}</strong>
        {presence.detail && <span>{presence.detail}</span>}
      </div>
      {presence.canPass && onPass && (
        <button disabled={pending} onClick={onPass}>
          Pass this round
          <small>Their seat stays theirs.</small>
        </button>
      )}
    </div>
  );
}
