import { CompanionName } from "./CompanionIdentity";
import { useState } from "react";
import { ArrowRight, Shuffle } from "lucide-react";
import { games, heatLabels, type Heat, type Mode } from "../data/prompts";
import { Switch } from "./ui/switch";
import type { OnlineState } from "../lib/use-online-room";
import "../next-game.css";

/**
 * After a game ends, the host carries on in the same room: the same game
 * again, or a new game, mood and length. No new link is needed. Both players
 * land back in the lounge and can see what is about to start.
 */
export function NextGame({
  state,
  action,
  pending,
}: {
  state: OnlineState;
  action: (name: string, input?: unknown) => Promise<unknown>;
  pending: boolean;
}) {
  const [changing, setChanging] = useState(false);
  // Some games set their own size (Both Sides is exactly two, Who Said It? needs
  // three or more), so this table can only pick the ones that fit it.
  const count = state.members.length;
  const fits = (id: Mode) => {
    const game = games.find((g) => g.id === id);
    return !game || (count >= game.min && count <= game.max);
  };
  const [mode, setMode] = useState<Mode>(fits(state.mode) ? state.mode : "mix");
  const [heat, setHeat] = useState<Heat>(state.heat);
  const [deep, setDeep] = useState(state.deep);
  const [rounds, setRounds] = useState(state.rounds);
  const name = (id: Mode) =>
    id === "mix"
      ? "Mix all twelve"
      : (games.find((game) => game.id === id)?.name ?? "A new game");
  const go = () =>
    void action("continue", { mode, heat, rounds, deep, edition: 2 });
  const partner =
    state.members.length === 2
      ? state.members.find((m) => m.id !== state.you)
      : undefined;

  return (
    <div className="next-game">
      <p className="next-game-plan" aria-live="polite">
        <strong>{name(mode)}</strong>
        <span>
          {rounds} rounds · {heatLabels[heat]}
          {deep ? " · Go deeper" : ""}
        </span>
      </p>
      {changing && (
        <div className="next-game-pickers">
          <fieldset>
            <legend>Pick a game</legend>
            <div className="next-game-decks">
              {(["mix", ...games.map((g) => g.id)] as Mode[]).map((id) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={mode === id}
                  onClick={() => setMode(id)}
                  disabled={pending || !fits(id)}
                >
                  {id === "mix" ? (
                    <Shuffle size={15} aria-hidden="true" />
                  ) : null}
                  {name(id)}
                  {!fits(id) ? (
                    <small>
                      {id === "bothsides"
                        ? " · two players only"
                        : " · needs three or more"}
                    </small>
                  ) : null}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Set the mood</legend>
            <div className="online-segments">
              {(["chill", "bold", "afterdark"] as Heat[]).map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={heat === value}
                  onClick={() => setHeat(value)}
                  disabled={pending}
                >
                  {heatLabels[value]}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="next-game-deeper">
            <label htmlFor="next-game-deep">Go deeper</label>
            <Switch
              id="next-game-deep"
              checked={deep}
              onCheckedChange={setDeep}
              disabled={pending}
            />
          </div>
          <fieldset>
            <legend>How long?</legend>
            <div className="online-segments">
              {[8, 16, 24].map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={rounds === value}
                  onClick={() => setRounds(value)}
                  disabled={pending}
                >
                  {value} rounds
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}
      <button className="online-primary" disabled={pending} onClick={go}>
        {pending
          ? "Setting up…"
          : changing
            ? "Set up the next game"
            : "Play again"}
        <ArrowRight size={17} />
      </button>
      <button
        type="button"
        className="account-text-button"
        disabled={pending}
        onClick={() => setChanging((open) => !open)}
        aria-expanded={changing}
      >
        {changing ? "Keep the same game" : "Choose something else"}
      </button>
      <p className="next-game-note">
        {partner ? <CompanionName person={partner} /> : "Everyone"} sees what’s
        next before the first card, and you stay in the same room. No new link.
      </p>
    </div>
  );
}
