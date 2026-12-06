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
import { companionAction, type CompanionPersona } from "../lib/companions";
import { AICompanionBadge } from "./CompanionIdentity";
import { ProfileAvatar } from "./ProfileSettings";

export function RoomSetup({
  onCreated,
  onHome,
  onFindPlayers,
  companion,
  onChooseCompanion,
}: {
  onCreated: (room: OnlineState, invite: string) => void;
  onHome: () => void;
  onFindPlayers: () => void;
  companion?: { persona: CompanionPersona; memoryEnabled: boolean } | null;
  onChooseCompanion?: () => void;
}) {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<Mode>(() => {
    const deck = new URLSearchParams(location.search).get("deck");
    return games.some((game) => game.id === deck) ? (deck as Mode) : "mix";
  });
  const [heat, setHeat] = useState<Heat>("bold");
  const [rounds, setRounds] = useState(16);
  const [deep, setDeep] = useState(false);
  const [preset, setPreset] = useState<"first-deal" | "custom">(() => {
    const deck = new URLSearchParams(location.search).get("deck");
    return deck && deck !== "mix" ? "custom" : "first-deal";
  });
  const [warmup, setWarmup] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const selected = games.find((game) => game.id === mode);
  const create = async (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const config =
        preset === "first-deal"
          ? {
              mode: "mix",
              heat: "chill",
              rounds: 8,
              deep: false,
              edition: 3,
              preset,
            }
          : { mode, heat, rounds, deep, edition: 3, preset, warmup };
      const data = companion
        ? await companionAction("create", {
            companionKey: companion.persona.key,
            memoryEnabled: companion.memoryEnabled,
            config,
          })
        : await onlineRequest("/api/online/room", {
            action: "create",
            input: config,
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
          <p>A quick first game, or a night you make your own.</p>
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
      {companion ? (
        <aside className="companion-selected">
          <ProfileAvatar profile={companion.persona} size={44} />
          <div>
            <strong>
              {companion.persona.name} <AICompanionBadge />
            </strong>
            <p>{companion.persona.bio}</p>
            <small>
              Memory {companion.memoryEnabled ? "on" : "off"} · You host the
              table
            </small>
          </div>
          <button className="account-text-button" onClick={onChooseCompanion}>
            Change companion
          </button>
        </aside>
      ) : (
        onChooseCompanion && (
          <button className="studio-find-players" onClick={onChooseCompanion}>
            <span>
              <strong>Play with an AI companion</strong>
              <span>Fictional characters. Real games, at your own pace.</span>
            </span>
            <AICompanionBadge />
            <ArrowRight size={18} />
          </button>
        )
      )}
      <form className="studio-form" onSubmit={create}>
        <section
          className="first-deal-plan"
          aria-labelledby="first-deal-heading"
        >
          <span className="eyebrow">A good place to start</span>
          <h2 id="first-deal-heading">First Deal</h2>
          <p>
            Eight easy rounds from eight games. Your first reveal starts with
            Would You Rather. Two can play, and more can join with the invite
            link.
          </p>
          <p>
            <strong>Chill · 8 rounds · Go deeper off</strong>
          </p>
          <div className="online-segments">
            <button
              type="button"
              aria-pressed={preset === "first-deal"}
              onClick={() => setPreset("first-deal")}
            >
              Choose First Deal
            </button>
            <button
              type="button"
              aria-pressed={preset === "custom"}
              onClick={() => setPreset("custom")}
            >
              Make it your own
            </button>
          </div>
          {preset === "first-deal" && (
            <button className="online-primary" disabled={pending}>
              {pending ? "Opening your room…" : "Create First Deal"}
              <ArrowRight size={17} />
            </button>
          )}
        </section>
        {preset === "custom" && (
          <>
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
                  <strong>Mix all twelve</strong>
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
                    aria-label={`${game.name} ${game.players} players`}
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
                    <span className="studio-deck-players">
                      {game.players} players
                    </span>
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
                      "Eight games, one table. We’ll switch the deck each round."}
                  </span>
                </p>
              </div>
              <p className="studio-deck-help">
                {selected?.id === "bothsides"
                  ? "Both Sides is a two-player game, so this room stays at two."
                  : selected?.id === "whosaid"
                    ? `Who Said It? needs at least three players, and up to ${selected.max} can play.`
                    : `Two players to start; up to ${selected?.max ?? 8} can join with the invite link. ${mode === "mix" ? "Both Sides sits out when three or more play, and Who Said It? joins once there are three." : ""}`}
              </p>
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
                <Switch
                  id="online-deep"
                  checked={deep}
                  onCheckedChange={setDeep}
                />
              </div>
              <fieldset className="studio-rounds">
                <legend>How long are we staying?</legend>
                <label className="account-check">
                  <input
                    type="checkbox"
                    checked={warmup}
                    onChange={(e) => setWarmup(e.target.checked)}
                  />
                  <span>
                    Warm up · start Chill and ask everyone before going further.
                  </span>
                </label>
                <div className="online-segments studio-segments">
                  {[8, 16, 24].map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={rounds === value}
                      onClick={() => setRounds(value)}
                    >
                      {value === 8
                        ? "Short"
                        : value === 16
                          ? "Standard"
                          : "Long"}
                      <span> · {value} rounds</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="studio-plan">
                <span>{selected?.name ?? "All twelve games"}</span>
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
          </>
        )}
        {preset === "first-deal" && error && (
          <p className="online-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </motion.main>
  );
}
