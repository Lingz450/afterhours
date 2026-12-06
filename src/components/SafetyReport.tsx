import { CompanionName, AICompanionBadge } from "./CompanionIdentity";
import { useState } from "react";
import { Modal } from "./Modal";
import { ThemedSelect } from "./ThemedSelect";
import { onlineRequest } from "../lib/account";
export function SafetyReport({
  player,
  roomId,
  onClose,
}: {
  player: {
    id: string;
    name: string;
    isCompanion?: boolean;
    companionKey?: string;
  };
  roomId?: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("harassment"),
    [note, setNote] = useState(""),
    [include, setInclude] = useState(false),
    [block, setBlock] = useState(true),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState(false);
  return (
    <Modal
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title={
        done
          ? "Your report is with the reviewer."
          : `Report ${player.name}${player.isCompanion ? " (AI companion)" : ""}`
      }
      description={
        done
          ? block
            ? "You won’t see this player again."
            : "Thank you for helping keep this space comfortable."
          : "Reports are private and reviewed by the site owner. Share only what is needed."
      }
    >
      {player.isCompanion && (
        <p className="companion-section-label">
          <AICompanionBadge /> Feedback about an AI character
        </p>
      )}
      {done ? (
        <button className="online-primary" onClick={onClose}>
          Done
        </button>
      ) : (
        <form
          className="account-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (pending) return;
            setPending(true);
            setError("");
            void onlineRequest("/api/online/report", {
              playerId: player.id,
              roomId,
              reason,
              note,
              includeMessages: include,
              block,
            })
              .then(() => setDone(true))
              .catch((e) => setError(e.message))
              .finally(() => setPending(false));
          }}
        >
          <div className="themed-field">
            <span>What happened?</span>
            <ThemedSelect
              label="What happened?"
              value={reason}
              onChange={setReason}
              options={[
                { value: "harassment", label: "Harassment or pressure" },
                { value: "photo", label: "Explicit or inappropriate photo" },
                { value: "underage", label: "May be under 18" },
                { value: "spam", label: "Spam" },
                { value: "other", label: "Something else" },
              ]}
            />
          </div>
          <label>
            Anything the reviewer should know? Optional
            <textarea
              maxLength={1000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          </label>
          {roomId && (
            <label className="account-check">
              <input
                type="checkbox"
                checked={include}
                onChange={(e) => setInclude(e.target.checked)}
              />
              <span>
                Attach the last 20 messages from this table. Voice-note audio is
                not attached. Evidence is retained for review for up to 90 days.
              </span>
            </label>
          )}
          <label className="account-check">
            <input
              type="checkbox"
              checked={block}
              onChange={(e) => setBlock(e.target.checked)}
            />
            <span>
              Block this player too. This closes shared rooms and removes the
              connection.
            </span>
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="online-primary" disabled={pending}>
            {pending ? "Sending…" : "Send private report"}
          </button>
        </form>
      )}
    </Modal>
  );
}

/** At a table of three or more, pick who you are reporting before the report form. */
export function ReportPicker({
  people,
  onPick,
  onClose,
}: {
  people: {
    id: string;
    name: string;
    isCompanion?: boolean;
    companionKey?: string;
  }[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title="Who are you reporting?"
      description="Choose the player. Reports are private and reviewed by the site owner."
    >
      <ul className="report-picker">
        {people.map((person) => (
          <li key={person.id}>
            <button type="button" onClick={() => onPick(person.id)}>
              <CompanionName person={person} />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
