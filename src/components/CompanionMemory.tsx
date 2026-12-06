import { useEffect, useState } from "react";
import { Trash2, RefreshCw } from "lucide-react";
import { onlineRequest } from "../lib/account";
import type { CompanionPersona } from "../lib/companions";
import { Modal } from "./Modal";
import { Switch } from "./ui/switch";
import { games } from "../data/prompts";
import { AICompanionBadge } from "./CompanionIdentity";
interface Memory {
  id: string;
  kind: string;
  content: string;
  importance?: number;
  sourceCompanionKey?: string;
}
interface MemoryData {
  companionKey: string;
  memoryEnabled: boolean;
  shareAcrossCompanions: boolean;
  memories: Memory[];
  patterns?: {
    games?: { game: string; rounds: number }[];
    typicalMessageLength?: number;
  };
}
export function CompanionMemory({
  persona,
  onClose,
}: {
  persona: CompanionPersona;
  onClose: () => void;
}) {
  const [data, setData] = useState<MemoryData | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    void onlineRequest(
      `/api/online/companion-memory?companionKey=${encodeURIComponent(persona.key)}`,
    )
      .then((next) => {
        if (live) setData(next);
      })
      .catch(() => {
        if (live) setError("We couldn’t open your memories. Try again.");
      });
    return () => {
      live = false;
    };
  }, [persona.key, retry]);
  const act = async (body: object) => {
    setPending(true);
    setError("");
    try {
      const next = await onlineRequest("/api/online/companion-memory", {
        companionKey: persona.key,
        ...body,
      });
      if (next.memories) setData(next);
      else setRetry((v) => v + 1);
      setConfirming(false);
    } catch {
      setError(
        "That change didn’t save. Your memories haven’t changed. Try again.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <Modal
      open
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
      title={`What ${persona.name} remembers`}
      description="Your memories. Your choice. Delete a detail, start fresh, or keep memory off."
      className="companion-memory-dialog"
    >
      <div className="companion-section-label">
        <AICompanionBadge />
        <span>Private to your account</span>
      </div>
      {error && (
        <div role="alert" className="companion-notice">
          <p>{error}</p>
          {!data && (
            <button
              className="account-text-button"
              onClick={() => {
                setError("");
                setRetry((v) => v + 1);
              }}
            >
              <RefreshCw size={15} /> Try again
            </button>
          )}
        </div>
      )}
      {!data ? (
        <p role="status">Opening your memories…</p>
      ) : (
        <>
          <div className="companion-memory-choice">
            <div>
              <label htmlFor="companion-memory-enabled">
                Remember our nights
              </label>
              <p>
                Turning this off stops new memories and their use in replies.
              </p>
            </div>
            <Switch
              id="companion-memory-enabled"
              checked={data.memoryEnabled}
              disabled={pending}
              onCheckedChange={(value) =>
                void act({
                  action: "settings",
                  memoryEnabled: value,
                  shareAcrossCompanions: data.shareAcrossCompanions,
                })
              }
            />
          </div>
          <div className="companion-memory-choice">
            <div>
              <label htmlFor="companion-memory-sharing">
                Share with my other AI companions
              </label>
              <p>
                Off unless you choose it. Human players never receive these
                memories.
              </p>
            </div>
            <Switch
              id="companion-memory-sharing"
              checked={data.shareAcrossCompanions}
              disabled={pending || !data.memoryEnabled}
              onCheckedChange={(value) =>
                void act({
                  action: "settings",
                  memoryEnabled: data.memoryEnabled,
                  shareAcrossCompanions: value,
                })
              }
            />
          </div>
          {data.memoryEnabled && Boolean(data.patterns?.games?.length) && (
            <section className="companion-patterns">
              <h3>How you like to play</h3>
              <p>
                Based only on your nights with {persona.name}. These preferences
                are cleared when you forget everything.
              </p>
              <ul>
                {data.patterns?.games
                  ?.slice()
                  .sort((a, b) => b.rounds - a.rounds)
                  .slice(0, 3)
                  .map((g) => (
                    <li key={g.game}>
                      {games.find((game) => game.id === g.game)?.name ??
                        "A familiar game"}{" "}
                      is one of your usual games.
                    </li>
                  ))}
                {Boolean(data.patterns?.typicalMessageLength) && (
                  <li>
                    {(data.patterns?.typicalMessageLength ?? 0) < 100
                      ? "You tend to keep replies short."
                      : "You often take a little space to share your thoughts."}
                  </li>
                )}
              </ul>
            </section>
          )}
          {!data.memories.length ? (
            <div className="companion-empty">
              <h3>A fresh start.</h3>
              <p>
                {data.memoryEnabled
                  ? "Nothing saved yet. Meaningful details can appear here after you play."
                  : "Memory is off. Nothing needs to be remembered for a good game."}
              </p>
            </div>
          ) : (
            <ul className="companion-memory-list">
              {data.memories.map((m) => (
                <li key={m.id}>
                  <div>
                    <small>{m.kind.replaceAll("_", " ")}</small>
                    <p>{m.content}</p>
                    {m.sourceCompanionKey &&
                      m.sourceCompanionKey !== persona.key && (
                        <small>
                          Shared from{" "}
                          {m.sourceCompanionKey.charAt(0).toUpperCase() +
                            m.sourceCompanionKey.slice(1)}
                          . Deleting this also removes it there.
                        </small>
                      )}
                  </div>
                  <button
                    className="companion-icon-button"
                    aria-label={`Forget: ${m.content}`}
                    disabled={pending}
                    onClick={() =>
                      void act({ action: "delete", memoryId: m.id })
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {data.memories.length > 0 && (
            <button
              className="account-text-button companion-danger"
              disabled={pending}
              onClick={() => setConfirming(true)}
            >
              <Trash2 size={15} /> Forget everything
            </button>
          )}
          {confirming && (
            <section
              className="companion-confirm"
              role="group"
              aria-labelledby="companion-forget-heading"
            >
              <h3 id="companion-forget-heading">
                Forget everything with {persona.name}?
              </h3>
              <p>
                These saved details will be deleted. This won’t delete your
                account or a room’s chat.
              </p>
              <div className="companion-inline-actions">
                <button
                  className="online-primary"
                  disabled={pending}
                  onClick={() => void act({ action: "forget" })}
                >
                  Yes, forget everything
                </button>
                <button
                  className="account-text-button"
                  disabled={pending}
                  onClick={() => setConfirming(false)}
                >
                  Keep my memories
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </Modal>
  );
}
