import { useEffect, useState } from "react";
import { ArrowRight, Brain, RefreshCw } from "lucide-react";
import { Modal } from "./Modal";
import { ProfileAvatar } from "./ProfileSettings";
import { AICompanionBadge } from "./CompanionIdentity";
import { CompanionMemory } from "./CompanionMemory";
import {
  companionCatalogue,
  companionAction,
  relationshipKey,
  type CompanionCatalogue,
  type CompanionPersona,
} from "../lib/companions";
export function CompanionHub({
  open,
  onClose,
  onPick,
  onEnter,
}: {
  open: boolean;
  onClose: () => void;
  onPick: () => void;
  onEnter: (id: string) => void;
}) {
  const [data, setData] = useState<CompanionCatalogue | null>(null);
  const [memory, setMemory] = useState<CompanionPersona | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void companionCatalogue()
      .then((next) => {
        if (live) setData(next);
      })
      .catch(() => {
        if (live) setError("Your companions are taking a moment. Try again.");
      });
    return () => {
      live = false;
    };
  }, [open, retry]);
  return (
    <>
      <Modal
        open={open}
        onOpenChange={(v) => {
          if (!v) onClose();
        }}
        title="Your AI companions."
        description="Familiar company. Memories you control."
      >
        <aside className="companion-explainer">
          <AICompanionBadge />
          <p>
            These are fictional AI characters. They don’t replace real people.
            Memory is optional, private to your account, and yours to delete.
          </p>
        </aside>
        {error && (
          <div role="alert" className="companion-notice">
            <p>{error}</p>
            <button
              className="account-text-button"
              onClick={() => {
                setError("");
                setRetry((v) => v + 1);
              }}
            >
              <RefreshCw size={15} /> Try again
            </button>
          </div>
        )}
        {!data ? (
          <p role="status">Opening your companions…</p>
        ) : (
          <div className="companion-relationships">
            {data.personas.map((p) => {
              const relationship = data.relationships.find(
                (r) => relationshipKey(r) === p.key,
              );
              return (
                <article className="companion-relationship" key={p.key}>
                  <header>
                    <ProfileAvatar profile={p} size={44} />
                    <div>
                      <h3>
                        {p.name} <AICompanionBadge />
                      </h3>
                      <p>
                        {relationship?.nightsPlayed
                          ? `${relationship.nightsPlayed} ${relationship.nightsPlayed === 1 ? "night" : "nights"} together`
                          : p.bio}
                      </p>
                    </div>
                  </header>
                  <p className="companion-small">
                    {relationship?.blocked ? "Blocked · " : ""}Memory{" "}
                    {relationship?.memoryEnabled ? "on" : "off"}
                  </p>
                  <div className="companion-inline-actions">
                    <button
                      className="online-primary"
                      disabled={
                        !data.enabled ||
                        !data.configured ||
                        Boolean(pending) ||
                        Boolean(relationship?.blocked)
                      }
                      onClick={() => {
                        setPending(p.key);
                        void companionAction("create", {
                          companionKey: p.key,
                          memoryEnabled: relationship?.memoryEnabled ?? false,
                          config: {
                            mode: "mix",
                            heat: "chill",
                            deep: false,
                            rounds: 8,
                            edition: 3,
                          },
                        })
                          .then((next) => {
                            onClose();
                            onEnter(next.room.id);
                          })
                          .catch(() =>
                            setError("That table didn’t open. Try again."),
                          )
                          .finally(() => setPending(""));
                      }}
                    >
                      {pending === p.key ? "Opening…" : "Play again"}
                      <ArrowRight size={15} />
                    </button>
                    <button
                      className="account-text-button"
                      onClick={() => setMemory(p)}
                    >
                      <Brain size={15} /> What {p.name} remembers
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
        <button className="account-text-button" onClick={onPick}>
          Choose a companion for a new game <ArrowRight size={15} />
        </button>
      </Modal>
      {memory && (
        <CompanionMemory
          persona={memory}
          onClose={() => {
            setMemory(null);
            setRetry((v) => v + 1);
          }}
        />
      )}
    </>
  );
}
