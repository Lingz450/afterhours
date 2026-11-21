import { useState } from "react";
import { Bookmark, Plus, Trash2 } from "lucide-react";
import {
  games,
  heatLabels,
  prompts,
  promptText,
  type Heat,
  type Kind,
  type Prompt,
} from "../data/prompts";
import { Modal } from "./Modal";
import { FlameFrame } from "./FlameFrame";
import GlideSelect from "./reactbits/GlideSelect";

export function Shelf({
  open,
  onOpenChange,
  favorites,
  custom,
  onUnsave,
  onAdd,
  onDelete,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  favorites: Prompt[];
  custom: Prompt[];
  onUnsave: (p: Prompt) => void;
  onAdd: (p: Prompt) => void;
  onDelete: (p: Prompt) => void;
}) {
  const [tab, setTab] = useState("saved");
  const [text, setText] = useState("");
  const [kind, setKind] = useState<Kind>("truth");
  const [heat, setHeat] = useState<Heat>("chill");
  const [optionB, setOptionB] = useState("");
  const [error, setError] = useState("");
  const cards = tab === "saved" ? favorites : custom;
  const add = () => {
    if (!text.trim() || (kind === "rather" && !optionB.trim())) {
      setError(
        kind === "rather"
          ? "Both sides of the choice need a little something."
          : "Give your card a question or a dare.",
      );
      return;
    }
    const p: Prompt = {
      id: `custom-${crypto.randomUUID()}`,
      kind,
      heat,
      text: kind === "rather" ? "Would you rather…" : text.trim(),
      custom: true,
      ...(kind === "rather"
        ? { options: [text.trim(), optionB.trim()] as [string, string] }
        : {}),
    };
    if (
      [...prompts, ...custom].some(
        (item) =>
          promptText(item).toLowerCase() === promptText(p).toLowerCase(),
      )
    ) {
      setError("That card is already in the deck. Give us something new.");
      return;
    }
    onAdd(p);
    setText("");
    setOptionB("");
    setError("");
  };
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="The keepers."
      description="Saved on this device. These cards are a personal collection; they do not join online games."
    >
      <div className="shelf-tabs" role="group" aria-label="Card collection">
        <button aria-pressed={tab === "saved"} onClick={() => setTab("saved")}>
          Saved cards<span>{favorites.length}</span>
        </button>
        <button
          aria-pressed={tab === "custom"}
          onClick={() => setTab("custom")}
        >
          Your cards<span>{custom.length}</span>
        </button>
      </div>
      {tab === "custom" && (
        <form
          className="custom-form"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div className="custom-selects">
            <GlideSelect
              value={kind}
              onChange={(v) => setKind(v as Kind)}
              size="lg"
              options={[
                { value: "truth", label: "Truth" },
                { value: "dare", label: "Dare" },
                ...games
                  .filter((g) => ["never", "likely", "rather"].includes(g.id))
                  .map((g) => ({ value: g.id, label: g.name })),
              ]}
              ariaLabel="Custom card type"
            />
            <GlideSelect
              value={heat}
              onChange={(v) => setHeat(v as Heat)}
              size="lg"
              options={Object.entries(heatLabels).map(([value, label]) => ({
                value,
                label,
              }))}
              ariaLabel="Custom card intensity"
              align="right"
            />
          </div>
          <label className="sr-only" htmlFor="custom-text">
            {kind === "rather" ? "First option" : "Your question or dare"}
          </label>
          <textarea
            id="custom-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={kind === "rather" ? 240 : 350}
            placeholder={
              kind === "rather"
                ? "Would you rather… (first option)"
                : "Write something only your group would ask…"
            }
            rows={3}
          />
          {kind === "rather" && (
            <>
              <label className="sr-only" htmlFor="custom-option-b">
                Second option
              </label>
              <textarea
                id="custom-option-b"
                maxLength={240}
                value={optionB}
                onChange={(e) => setOptionB(e.target.value)}
                placeholder="Or… (second option)"
                rows={2}
              />
            </>
          )}
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button button-secondary" type="submit">
            <Plus size={16} />
            Save on this device
          </button>
          <p className="field-hint">
            Your cards stay in this browser. Online tables use the Afterhours
            decks.
          </p>
        </form>
      )}
      <div className="shelf-list">
        {!cards.length ? (
          <div className="shelf-empty">
            <Bookmark size={30} />
            <h3>
              {tab === "saved"
                ? "You’ll know it when you see it."
                : "An inside joke belongs here."}
            </h3>
            <p>
              {tab === "saved"
                ? "Tap the bookmark on a revealed card to keep it here."
                : "Your first card is one good question away."}
            </p>
          </div>
        ) : (
          cards.map((p) => (
            <article className="shelf-card" key={p.id}>
              <FlameFrame game={p.kind === "dare" ? "truth" : p.kind} />
              <div>
                <span className="eyebrow">
                  {p.kind} · {heatLabels[p.heat]}
                </span>
                <p>{promptText(p)}</p>
              </div>
              <button
                className="icon-button"
                aria-label={
                  tab === "saved" ? "Remove saved card" : "Delete custom card"
                }
                onClick={() => (tab === "saved" ? onUnsave(p) : onDelete(p))}
              >
                {tab === "saved" ? (
                  <Bookmark size={18} fill="currentColor" />
                ) : (
                  <Trash2 size={18} />
                )}
              </button>
            </article>
          ))
        )}
      </div>
    </Modal>
  );
}
