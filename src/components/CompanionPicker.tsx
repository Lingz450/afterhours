import { useEffect, useState } from "react";
import { ArrowRight, Check, RefreshCw } from "lucide-react";
import { Modal } from "./Modal";
import { Switch } from "./ui/switch";
import { ProfileAvatar } from "./ProfileSettings";
import { AICompanionBadge } from "./CompanionIdentity";
import { games } from "../data/prompts";
import {
  companionCatalogue,
  relationshipKey,
  type CompanionCatalogue,
  type CompanionPersona,
} from "../lib/companions";

export function CompanionPicker({
  open,
  onOpenChange,
  onChoose,
  title = "Good company, anytime.",
  pending = false,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  onChoose: (persona: CompanionPersona, memoryEnabled: boolean) => void;
  title?: string;
  pending?: boolean;
}) {
  const [data, setData] = useState<CompanionCatalogue | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void companionCatalogue()
      .then((next) => {
        if (live) {
          setData(next);
          setError("");
        }
      })
      .catch(() => {
        if (live) setError("We couldn’t open the companion list. Try again.");
      });
    return () => {
      live = false;
    };
  }, [open, retry]);
  const persona = data?.personas.find((p) => p.key === selected);
  const savedMemoryEnabled =
    data?.relationships.find((r) => relationshipKey(r) === selected)
      ?.memoryEnabled ?? false;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="Choose an openly AI character to join your table."
      className="companion-picker-dialog"
    >
      <aside className="companion-explainer">
        <AICompanionBadge />
        <p>
          Companions are AI characters, not people. If you enable memory, they
          can remember your nights. You can see or delete those memories any
          time.
        </p>
      </aside>
      {error ? (
        <div className="companion-empty" role="alert">
          <p>{error}</p>
          <button
            className="account-text-button"
            onClick={() => setRetry((v) => v + 1)}
          >
            <RefreshCw size={15} /> Try again
          </button>
        </div>
      ) : !data ? (
        <p role="status">Finding your company…</p>
      ) : (
        <>
          {(!data.enabled || !data.configured) && (
            <p className="companion-notice" role="status">
              AI companions aren’t available on this server yet. You can still
              invite someone or find a player.
            </p>
          )}
          <div
            className="companion-picker-grid"
            role="group"
            aria-label="Choose an AI companion"
          >
            {data.personas.map((p) => (
              <button
                type="button"
                key={p.key}
                className="companion-persona"
                aria-pressed={selected === p.key}
                onClick={() => {
                  setSelected(p.key);
                  setMemoryEnabled(
                    data.relationships.find((r) => relationshipKey(r) === p.key)
                      ?.memoryEnabled ?? false,
                  );
                }}
                disabled={pending}
              >
                <span className="companion-persona-top">
                  <ProfileAvatar profile={p} size={52} />
                  <span className="companion-persona-title">
                    <strong>
                      {p.name} <AICompanionBadge />
                    </strong>
                    <small>AI character · {p.age}</small>
                  </span>
                  {selected === p.key && (
                    <Check
                      className="companion-picked"
                      size={18}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="companion-persona-bio">{p.bio}</span>
                <span className="companion-persona-games">
                  Best at{" "}
                  {p.bestAt
                    .map((g) => games.find((x) => x.id === g)?.name ?? g)
                    .join(" · ")}
                </span>
                <span className="companion-persona-flirt">
                  Flirt level {p.flirtLevel} of 3
                </span>
              </button>
            ))}
          </div>
          <div className="companion-memory-choice">
            <div>
              <label htmlFor="companion-picker-memory">
                Remember our nights
              </label>
              <p>
                {savedMemoryEnabled
                  ? "Uses your saved preference. Private to you and this companion."
                  : "Off by default. Private to you and this companion."}
              </p>
            </div>
            <Switch
              id="companion-picker-memory"
              checked={memoryEnabled}
              onCheckedChange={setMemoryEnabled}
            />
          </div>
          {savedMemoryEnabled && !memoryEnabled && (
            <p className="companion-small">
              This stops using and saving memories. To also forget saved
              memories, open Your AI companions &amp; memory and choose Forget
              everything.
            </p>
          )}
          <button
            className="online-primary companion-choose"
            disabled={!persona || !data.enabled || !data.configured || pending}
            onClick={() => {
              if (persona) onChoose(persona, memoryEnabled);
            }}
          >
            {pending
              ? "Opening your table…"
              : persona
                ? `Play with ${persona.name}`
                : "Choose your companion"}
            <ArrowRight size={17} />
          </button>
        </>
      )}
    </Modal>
  );
}
