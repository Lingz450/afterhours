import { useState, type CSSProperties, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  LockKeyhole,
  Shuffle,
} from "lucide-react";
import { games, type Heat, type Mode } from "../data/prompts";
import { onlineRequest } from "../lib/account";
import type { OnlineState } from "../lib/use-online-room";
import { PrintedCard } from "./LandingCards";
import { Switch } from "./ui/switch";
import Magnet from "./reactbits/Magnet";

export function RoomSetup({
  onCreated,
  onHome,
  onFindPlayers,
}: {
  onCreated: (room: OnlineState, invite: string) => void;
  onHome: () => void;
  onFindPlayers: () => void;
}) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>(() => {
    const deck = new URLSearchParams(location.search).get("deck");
    return games.some((game) => game.id === deck) ? (deck as Mode) : "mix";
  });
  const [heat, setHeat] = useState<Heat>("bold");
  const [rounds, setRounds] = useState(16);
  const [deep, setDeep] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const selected = games.find((game) => game.id === mode);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const data = await onlineRequest("/api/online/room", {
        action: "create",
        input: { mode, heat, rounds, deep, edition: 2 },
      });
      onCreated(data.room, data.invite);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Could not open a room.",
      );
    } finally {
      setPending(false);
    }
  };
  return (
    <motion.main
      className="online-setup online-studio"
      id="main"
      initial={reduced ? false : { opacity: 0.9, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
    >
      <button className="online-back" onClick={onHome}>
        <ArrowLeft size={16} />
        Back to the games
      </button>
      <div className="studio-heading">
        <div>
          <h1>What are we playing?</h1>
          <p>Pick a deck, set the mood, and invite your people.</p>
        </div>
        <span className="studio-private">
          <LockKeyhole size={14} />
          Your own private room
        </span>
      </div>
      <button
        type="button"
        className="studio-find-players"
        onClick={onFindPlayers}
      >
        <span>
          <strong>Need someone to play with?</strong>
          <span>Find a player and send them a nudge.</span>
        </span>
        <ArrowRight size={20} />
      </button>
      <form className="studio-form" onSubmit={create}>
        <fieldset className="studio-deck-picker">
          <legend>Pick your deck</legend>
          <button
            type="button"
            className="studio-mix"
            aria-pressed={mode === "mix"}
            onClick={() => setMode("mix")}
          >
            <span className="studio-mix-icon">
              <Shuffle size={21} />
            </span>
            <span>
              <strong>Mix all seven</strong>
              <small>A different kind of trouble every round.</small>
            </span>
            <span className="studio-selection" aria-hidden="true">
              {mode === "mix" && <Check size={15} />}
            </span>
          </button>
          <div className="studio-decks">
            {games.map((game) => (
              <motion.button
                type="button"
                key={game.id}
                className={`studio-deck studio-deck-${game.id}`}
                aria-label={`${game.name} 2 players`}
                aria-pressed={mode === game.id}
                onClick={() => setMode(game.id)}
                style={{ "--deck-tint": game.color } as CSSProperties}
                whileHover={reduced ? undefined : { y: -4 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="studio-deck-art" aria-hidden="true">
                  <span>
                    <PrintedCard game={game.id} />
                  </span>
                </span>
                <span className="studio-deck-name">{game.name}</span>
                <span className="studio-deck-players">2 players</span>
                <span className="studio-selection" aria-hidden="true">
                  {mode === game.id && <Check size={13} />}
                </span>
              </motion.button>
            ))}
          </div>
          <div className="studio-deck-note" aria-live="polite">
            <span className="studio-note-mark" aria-hidden="true">
              {selected ? <Check size={16} /> : <Shuffle size={16} />}
            </span>
            <p>
              <strong>{selected?.name ?? "A little of everything."}</strong>
              <span>
                {selected?.description ??
                  "Seven games, one table. We’ll switch the deck each round."}
              </span>
            </p>
          </div>
        </fieldset>
        <section
          className="studio-controls"
          aria-labelledby="studio-mood-heading"
        >
          <fieldset>
            <legend id="studio-mood-heading">Set the mood</legend>
            <div className="online-segments studio-segments">
              {(
                [
                  ["chill", "Chill"],
                  ["bold", "Bold"],
                  ["afterdark", "After dark"],
                ] as const
              ).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={heat === value}
                  onClick={() => setHeat(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="studio-mood-note">
              {heat === "afterdark"
                ? "Direct questions about sex and what you both enjoy."
                : heat === "bold"
                  ? "For friends who don’t mind a little honesty."
                  : "Easy questions. A good place to warm up."}
            </p>
          </fieldset>
          <div className="studio-deeper">
            <div>
              <label htmlFor="online-deep">
                <Heart size={16} />
                Go deeper
              </label>
              <p>A few questions you don’t usually ask.</p>
            </div>
            <Switch id="online-deep" checked={deep} onCheckedChange={setDeep} />
          </div>
          <fieldset className="studio-rounds">
            <legend>How long are we staying?</legend>
            <div className="online-segments studio-segments">
              {[8, 16, 24].map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={rounds === value}
                  onClick={() => setRounds(value)}
                >
                  {value}
                  <span> rounds</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="studio-plan">
            <span>{selected?.name ?? "All seven games"}</span>
            <span>
              {rounds} rounds ·{" "}
              {heat === "afterdark"
                ? "After dark"
                : heat === "bold"
                  ? "Bold"
                  : "Chill"}
            </span>
          </div>
          {error && (
            <p className="online-error" role="alert">
              {error}
            </p>
          )}
          <Magnet
            wrapperClassName="studio-create-magnet"
            padding={8}
            maxOffset={2}
            magnetStrength={18}
            spring={{ stiffness: 80, damping: 22 }}
          >
            <button className="online-primary" disabled={pending}>
              {pending ? "Opening your room…" : "Create a private room"}
              <ArrowRight size={18} />
            </button>
          </Magnet>
        </section>
      </form>
    </motion.main>
  );
}
