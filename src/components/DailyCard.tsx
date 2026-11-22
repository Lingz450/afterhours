import { useEffect, useState } from "react";
import { onlineRequest } from "../lib/account";
import type { DailyState } from "../lib/night-types";
import { ThemedSelect } from "./ThemedSelect";
export function DailyCard({
  player,
}: {
  player: { id: string; name: string };
}) {
  const [card, setCard] = useState<DailyState | null>(null),
    [text, setText] = useState(""),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<string>();
  useEffect(() => {
    let alive = true;
    const refresh = () =>
      void onlineRequest("/api/online/daily", {
        action: "poll",
        playerId: player.id,
        ...(selected ? { id: selected } : {}),
      })
        .then((data) => {
          if (alive) {
            setCard(data.card);
            setError("");
          }
        })
        .catch((e) => {
          if (alive) setError(e.message);
        });
    refresh();
    const timer = setInterval(refresh, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [player.id, selected]);
  const act = async (body: object) => {
    if (pending || !card) return;
    setPending(true);
    setError("");
    try {
      const data = await onlineRequest("/api/online/daily", {
        playerId: player.id,
        id: card.id,
        ...body,
      });
      setCard(data.card);
      setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    } finally {
      setPending(false);
    }
  };
  return (
    <section className="daily-card">
      <span className="eyebrow">Tonight’s card · with {player.name}</span>
      {error && <p role="alert">{error}</p>}
      {!card ? (
        <p>Opening your shared card…</p>
      ) : (
        <>
          <h2>{card.prompt.text}</h2>
          {(card.recent?.length ?? 0) > 1 && (
            <div className="themed-field">
              <span>Recent daily conversations</span>
              <ThemedSelect
                label="Recent daily conversations"
                value={selected ?? card.id}
                onChange={setSelected}
                options={(card.recent ?? []).map((c) => ({
                  value: c.id,
                  label: new Date(c.day).toLocaleDateString(),
                }))}
              />
            </div>
          )}
          <p>
            One card per UTC day, at your own pace. This conversation expires{" "}
            {new Date(card.expiresAt).toLocaleString()}.
          </p>
          {card.revealed ? (
            <>
              <div className="daily-reveal">
                {card.choices.map((c, i) => (
                  <article key={i}>
                    <strong>{c.you ? "You" : player.name}</strong>
                    <p>
                      {c.answer.type === "pass"
                        ? "Kept this one private."
                        : card.prompt.options[Number(c.answer.value)]}
                    </p>
                  </article>
                ))}
              </div>
              <p>{card.prompt.followUp}</p>
              <div
                className="daily-thread"
                aria-label="Your temporary daily conversation"
              >
                {card.messages.map((m) => (
                  <p key={m.id}>
                    <strong>{m.you ? "You" : player.name}: </strong>
                    {m.text}
                  </p>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void act({
                    action: "message",
                    clientId: crypto.randomUUID(),
                    text,
                  });
                }}
              >
                <label htmlFor="daily-message">
                  Keep talking
                  <textarea
                    id="daily-message"
                    maxLength={800}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={2}
                  />
                </label>
                <button
                  className="online-primary"
                  disabled={pending || !text.trim()}
                >
                  Send
                </button>
              </form>
            </>
          ) : card.yourAnswer ? (
            <p role="status">
              Your choice is locked. It reveals when you both answer or pass.
            </p>
          ) : (
            <div className="connection-options">
              {card.prompt.options.map((option, value) => (
                <button
                  className="connection-option"
                  key={option}
                  disabled={pending}
                  onClick={() =>
                    void act({
                      action: "answer",
                      answer: { type: "choice", value },
                    })
                  }
                >
                  {option}
                </button>
              ))}
              <button
                className="account-text-button"
                disabled={pending}
                onClick={() =>
                  void act({ action: "answer", answer: { type: "pass" } })
                }
              >
                Pass this card
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
