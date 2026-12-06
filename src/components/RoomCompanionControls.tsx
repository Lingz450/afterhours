import { useState } from "react";
import { Bot, Brain, UserMinus, ArrowRight } from "lucide-react";
import type { OnlineState } from "../lib/use-online-room";
import { companionAction } from "../lib/companions";
import { CompanionPicker } from "./CompanionPicker";
import { CompanionName, AICompanionBadge } from "./CompanionIdentity";
import { Switch } from "./ui/switch";

export function RoomCompanionControls({
  state,
  onRefresh,
}: {
  state: OnlineState;
  onRefresh: () => void;
}) {
  const [picker, setPicker] = useState(false);
  const [warmup, setWarmup] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const companion = state.companion;
  const member = state.members.find((m) => m.isCompanion);
  const host = state.you === state.hostId;
  const capacity = state.capacity ?? 8;
  const send = async (action: string, input: object = {}) => {
    setPending(true);
    setError("");
    try {
      await companionAction(action, { roomId: state.id, ...input });
      setPicker(false);
      onRefresh();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "That change didn’t save. Try again.",
      );
    } finally {
      setPending(false);
    }
  };
  if (!member && !host) return null;
  if (!member && state.members.length >= capacity) return null;
  return (
    <section
      className="room-companion-controls"
      aria-label="AI companion at this table"
    >
      {member ? (
        <>
          <div className="companion-room-heading">
            <Bot size={17} />
            <strong>
              <CompanionName person={member} />
            </strong>
            <span>
              {companion?.status === "thinking"
                ? "Thinking…"
                : companion?.status === "typing"
                  ? "Writing…"
                  : "AI player at your table"}
            </span>
          </div>
          <CompanionRoomNotice state={state} />
          {companion?.warmup && host && (
            <div className="companion-memory-choice">
              <div>
                <label htmlFor="keep-companion-on-join">
                  Stay when my friend joins
                </label>
                <p>
                  Off: your warm-up companion leaves when a real player arrives.
                </p>
              </div>
              <Switch
                id="keep-companion-on-join"
                checked={companion.keepOnJoin ?? false}
                disabled={pending}
                onCheckedChange={(value) =>
                  void send("add", {
                    companionKey: member.companionKey,
                    warmup: true,
                    keepOnJoin: value,
                  })
                }
              />
            </div>
          )}
          {companion?.removeRequested && host && (
            <p className="companion-notice" role="status">
              A player asked you to remove the AI companion.
            </p>
          )}
          <button
            className="account-text-button"
            disabled={pending}
            onClick={() => void send(host ? "remove" : "request-remove")}
          >
            <UserMinus size={15} />
            {pending
              ? "Updating…"
              : host
                ? "Remove AI player"
                : "Ask host to remove AI"}
          </button>
        </>
      ) : (
        <div className="companion-add-options">
          <button
            className="account-text-button"
            onClick={() => {
              setWarmup(false);
              setPicker(true);
            }}
          >
            <Bot size={17} /> Add an AI player <ArrowRight size={15} />
          </button>
          {state.phase === "waiting" && state.members.length === 1 && (
            <button
              className="account-text-button"
              onClick={() => {
                setWarmup(true);
                setPicker(true);
              }}
            >
              <Brain size={17} /> Warm up with an AI companion while you wait
            </button>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="companion-notice">
          {error}
        </p>
      )}
      <CompanionPicker
        open={picker}
        onOpenChange={setPicker}
        pending={pending}
        title={
          warmup ? "A little company while you wait." : "One more at the table."
        }
        onChoose={(persona, memoryEnabled) =>
          void send("add", {
            companionKey: persona.key,
            memoryEnabled,
            warmup,
            keepOnJoin: false,
          })
        }
      />
    </section>
  );
}

export function CompanionRoomNotice({ state }: { state: OnlineState }) {
  const c = state.companion;
  if (!c || !["retrying", "limit", "paused", "leaving"].includes(c.status))
    return null;
  const name =
    state.members.find((m) => m.id === c.profileId)?.name ?? "Your companion";
  return (
    <aside
      className={`companion-notice companion-notice-${c.status}`}
      role="status"
    >
      <AICompanionBadge />
      <div>
        <strong>
          {c.status === "limit"
            ? "Companion play limit reached."
            : c.status === "retrying"
              ? `${name} lost signal for a sec…`
              : c.status === "leaving"
                ? `${name} is leaving the table.`
                : "Let’s take a moment."}
        </strong>
        <p>
          {c.limit ||
            c.error ||
            (c.status === "retrying"
              ? "We’ll retry automatically. You can stay here or keep playing with real people."
              : c.status === "limit"
                ? "Your room and chat are still here. You can invite a person or return another day."
                : "You can leave whenever you like.")}
        </p>
        {c.support?.message && <p>{c.support.message}</p>}
        {c.support?.links?.map((link) =>
          /^https:\/\//.test(link.url) ? (
            <a href={link.url} target="_blank" rel="noreferrer" key={link.url}>
              {link.label}
              <ArrowRight size={14} />
            </a>
          ) : null,
        )}
      </div>
    </aside>
  );
}
