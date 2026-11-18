import { FlameFrame } from "./FlameFrame";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronLeft,
  LockKeyhole,
  Settings2,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { games, heatLabels, promptText, type Prompt } from "../data/prompts";
import {
  advanceSession,
  pickPrompt,
  revealRound,
  voteResults,
  type Session,
} from "../lib/game";
import { DeckArt, Star } from "./Art";
import { Logo } from "./Lobby";
import { Modal } from "./Modal";
import FlipCard from "./reactbits/FlipCard";
import ClickSpark from "./reactbits/ClickSpark";
import SloshGauge from "./reactbits/SloshGauge";

type Ballot = {
  phase: "idle" | "handoff" | "choose" | "results";
  index: number;
  votes: (string | null)[];
};
const initialBallot: Ballot = { phase: "idle", index: 0, votes: [] };

export function GameView({
  session,
  setSession,
  custom,
  onHome,
  onSave,
  favorites,
  onSound,
  sound,
  onSettings,
  playSound,
}: {
  session: Session;
  setSession: (s: Session) => void;
  custom: Prompt[];
  onHome: () => void;
  onSave: (p: Prompt) => void;
  favorites: Prompt[];
  onSound: () => void;
  sound: boolean;
  onSettings: () => void;
  playSound: (reveal?: boolean) => void;
}) {
  const [ballot, setBallot] = useState<Ballot>(initialBallot);
  const [remaining, setRemaining] = useState(30);
  const [timerRunning, setTimerRunning] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const game = games.find((g) => g.id === session.current.game)!;
  const { players } = session.config;
  const player = players[session.round % players.length];
  const prompt = session.current.prompt;
  const canPick = (kind: "truth" | "dare") =>
    pickPrompt(
      kind,
      session.config.heat,
      session.used,
      session.config.includeCustom ? custom : [],
      () => 0,
      session.config.deep,
    ) !== null;
  const progress =
    ((session.completed + session.skipped) / session.config.rounds) * 100;
  const cardRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!timerRunning || remaining <= 0) return;
    const id = window.setInterval(
      () => setRemaining((r) => Math.max(0, r - 1)),
      1000,
    );
    return () => clearInterval(id);
  }, [timerRunning, remaining]);
  const next = (skip = false) => {
    setTimerRunning(false);
    setRemaining(30);
    setBallot(initialBallot);
    setSession(advanceSession(session, skip, custom));
    playSound();
  };
  const reveal = (kind?: "truth" | "dare") => {
    if (session.current.revealed) return;
    setSession(revealRound(session, kind, custom));
    playSound(true);
    requestAnimationFrame(() => cardRef.current?.focus());
  };
  const cast = (value: string | null) => {
    playSound();
    const votes = [...ballot.votes, value];
    setBallot({
      phase: votes.length === players.length ? "results" : "handoff",
      index: Math.min(players.length - 1, ballot.index + 1),
      votes,
    });
  };
  const tally = voteResults(ballot.votes);
  const isVotingGame = game.id !== "truth";
  return (
    <main
      id="main"
      className="game-page"
      style={{ "--deck-color": game.color } as CSSProperties}
    >
      <header className="game-header">
        <button className="back-link" onClick={() => setExitOpen(true)}>
          <ChevronLeft size={18} />
          <span>The living room</span>
        </button>
        <Logo onClick={() => setExitOpen(true)} />
        <div className="header-controls">
          <button
            className="icon-button"
            aria-label={sound ? "Mute sound" : "Enable sound"}
            onClick={onSound}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            className="icon-button"
            aria-label="Game settings"
            onClick={onSettings}
          >
            <Settings2 size={18} />
          </button>
        </div>
      </header>
      <div className="round-progress">
        <span>
          <span className="live-dot" />
          {session.config.mode === "mix"
            ? "MIX IT UP"
            : game.name.toUpperCase()}
        </span>
        <div className="progress-track">
          <motion.div animate={{ width: `${progress}%` }} />
        </div>
        <span>
          ROUND {session.round + 1}
          <span className="muted"> / {session.config.rounds}</span>
        </span>
      </div>
      <div className="game-body">
        <div className="turn-heading">
          <span
            className={`avatar avatar-${(session.round % players.length) % 4}`}
          >
            {player[0].toUpperCase()}
          </span>
          <span>
            {game.id === "truth"
              ? `${player}, you’re up.`
              : "Everybody’s in on this one."}
          </span>
          <span className="heat-tag">{heatLabels[session.config.heat]}</span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${session.round}-${ballot.phase === "handoff" ? `handoff-${ballot.index}` : ballot.phase}`}
            className="round-area"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            {ballot.phase === "handoff" || ballot.phase === "choose" ? (
              <section className="ballot-panel">
                <FlameFrame game={game.id} />
                {ballot.phase === "handoff" ? (
                  <>
                    <span className="eyebrow">KEEP YOUR PICK TO YOURSELF</span>
                    <div
                      className={`handoff-avatar avatar-${ballot.index % 4}`}
                    >
                      {players[ballot.index][0].toUpperCase()}
                    </div>
                    <h2>Pass it to {players[ballot.index]}.</h2>
                    <p>
                      {ballot.index
                        ? "Your pick is tucked away. Next person, no peeking."
                        : "Everyone gets a private pick. We’ll reveal the room at the end."}
                    </p>
                    <button
                      className="button button-primary"
                      onClick={() =>
                        setBallot((b) => ({ ...b, phase: "choose" }))
                      }
                    >
                      I’m {players[ballot.index]}
                      <ArrowRight size={18} />
                    </button>
                    <span className="field-hint">
                      {ballot.index + 1} of {players.length} people
                    </span>
                  </>
                ) : (
                  <>
                    <span className="eyebrow">
                      {players[ballot.index].toUpperCase()}’S PICK
                    </span>
                    <h2 className="ballot-question">{prompt?.text}</h2>
                    <div className="vote-options">
                      {(game.id === "likely"
                        ? players
                        : game.id === "never"
                          ? ["I have", "Never"]
                          : (prompt?.options ?? [])
                      ).map((option, i) => (
                        <button
                          className="vote-option"
                          key={option}
                          onClick={() => cast(option)}
                        >
                          <span className="option-letter">
                            {game.id === "likely"
                              ? option[0].toUpperCase()
                              : String.fromCharCode(65 + i)}
                          </span>
                          {option}
                          <ArrowRight size={18} />
                        </button>
                      ))}
                    </div>
                    <button className="quiet-button" onClick={() => cast(null)}>
                      Sit this vote out
                    </button>
                  </>
                )}
              </section>
            ) : ballot.phase === "results" ? (
              <section className="results-panel">
                <FlameFrame game={game.id} />
                <span className="eyebrow">THE ROOM HAS SPOKEN</span>
                <h2>
                  {!tally.length
                    ? "A room full of mystery."
                    : tally.length > 1 && tally[0].count === tally[1].count
                      ? "Well, that’s a split."
                      : game.id === "likely"
                        ? `${tally[0].value}, you’ve been named.`
                        : game.id === "never"
                          ? "So, there are stories here."
                          : "Choices were made."}
                </h2>
                <p>{prompt && promptText(prompt)}</p>
                <div className="result-bars">
                  {tally.map((result) => (
                    <div key={result.value} className="result-row">
                      <div>
                        <span>{result.value}</span>
                        <span>
                          {result.count} {result.count === 1 ? "vote" : "votes"}
                        </span>
                      </div>
                      <div className="result-track">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${(result.count / players.length) * 100}%`,
                          }}
                          transition={{
                            duration: 0.7,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                {ballot.votes.some((v) => v === null) && (
                  <p className="field-hint">
                    {ballot.votes.filter((v) => v === null).length} sat this one
                    out.
                  </p>
                )}
                <button
                  className="button button-primary"
                  onClick={() => next()}
                >
                  Next card
                  <ArrowRight size={18} />
                </button>
              </section>
            ) : (
              <>
                {game.id === "truth" && !session.current.revealed ? (
                  <section className="truth-choice">
                    <DeckArt game="truth" />
                    <span className="eyebrow">
                      YOUR CALL, {player.toUpperCase()}
                    </span>
                    <h2>
                      A little honesty.
                      <br />
                      Or a little audacity?
                    </h2>
                    <div className="truth-buttons">
                      <button
                        className="button button-truth"
                        disabled={!canPick("truth")}
                        onClick={() => reveal("truth")}
                      >
                        Truth
                        <ArrowUpRight size={19} />
                      </button>
                      <button
                        className="button button-dare"
                        disabled={!canPick("dare")}
                        onClick={() => reveal("dare")}
                      >
                        Dare
                        <ArrowUpRight size={19} />
                      </button>
                    </div>
                    <p>No wrong choice. Well, probably.</p>
                  </section>
                ) : (
                  <div className="playing-card-wrap">
                    <FlameFrame game={game.id} />
                    <FlipCard
                      key={prompt?.id ?? session.round}
                      className="playing-card"
                      readOnly={session.current.revealed}
                      width={470}
                      height={350}
                      radius={24}
                      flipped={session.current.revealed}
                      onFlipChange={(flipped) => {
                        if (flipped) reveal();
                      }}
                      draggable={!session.current.revealed}
                      flipOnClick={!session.current.revealed}
                      tilt={!session.current.revealed}
                      hoverScale={1.015}
                      background={game.color}
                      color="#262321"
                      glareOpacity={0.13}
                      ariaLabel={
                        session.current.revealed
                          ? `${prompt?.kind === "dare" ? "Dare" : game.name}: ${prompt ? promptText(prompt) : ""}`
                          : `Reveal ${game.name} card`
                      }
                      front={
                        <div className="playing-cover">
                          <span className="eyebrow">
                            AFTERHOURS · {game.name.toUpperCase()}
                          </span>
                          <DeckArt game={game.id} />
                          <h2>
                            A good story
                            <br />
                            starts here.
                          </h2>
                          <span className="reveal-hint">
                            Tap or swipe to reveal
                            <ArrowUpRight size={17} />
                          </span>
                        </div>
                      }
                      back={
                        <div className="playing-prompt">
                          <div className="prompt-topline">
                            <span className="eyebrow">
                              {prompt?.kind === "dare"
                                ? "THE DARE"
                                : prompt?.kind === "truth"
                                  ? "THE TRUTH"
                                  : game.name.toUpperCase()}
                            </span>
                            <Star />
                          </div>
                          <h2
                            ref={cardRef}
                            tabIndex={-1}
                            className={prompt?.options ? "rather-question" : ""}
                          >
                            {prompt?.text}
                          </h2>
                          {prompt?.options && (
                            <div className="rather-options">
                              <span>{prompt.options[0]}</span>
                              <span className="rather-or">OR</span>
                              <span>{prompt.options[1]}</span>
                            </div>
                          )}
                          <span className="prompt-bottom">
                            {game.id === "truth"
                              ? "Your story. Your call."
                              : game.id === "likely"
                                ? "No pointing yet. We’re doing this privately."
                                : "Read it out. Give the room a second."}
                          </span>
                        </div>
                      }
                    />
                  </div>
                )}
                {session.current.revealed && (
                  <div className="revealed-actions">
                    {prompt?.kind === "dare" && session.config.timer && (
                      <div className="timer-widget">
                        <SloshGauge
                          value={(remaining / 30) * 100}
                          width={28}
                          height={38}
                          radius={7}
                          showValue={false}
                          liquidColor={game.color}
                          glassColor="#38343a"
                          ariaLabel="Dare time remaining"
                        />
                        <span aria-live="polite">
                          {remaining ? `${remaining}s` : "Time. Take a breath."}
                        </span>
                        {remaining > 0 && (
                          <button
                            className="quiet-button"
                            onClick={() => setTimerRunning((t) => !t)}
                          >
                            {timerRunning ? "Pause" : "Start timer"}
                          </button>
                        )}
                      </div>
                    )}
                    <div className="round-main-actions">
                      <button
                        className={`icon-button save-card ${prompt && favorites.some((p) => p.id === prompt.id) ? "saved" : ""}`}
                        aria-label={
                          prompt && favorites.some((p) => p.id === prompt.id)
                            ? "Unsave this card"
                            : "Save this card"
                        }
                        onClick={() => prompt && onSave(prompt)}
                      >
                        <Bookmark
                          size={21}
                          fill={
                            prompt && favorites.some((p) => p.id === prompt.id)
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                      <ClickSpark
                        sparkColor={game.color}
                        sparkCount={8}
                        sparkRadius={28}
                      >
                        <button
                          className="button button-primary"
                          onClick={() =>
                            isVotingGame
                              ? setBallot({
                                  ...initialBallot,
                                  phase: "handoff",
                                })
                              : next()
                          }
                        >
                          {isVotingGame
                            ? "Let’s vote"
                            : prompt?.kind === "dare"
                              ? "Dare done"
                              : "Story told"}
                          {isVotingGame ? (
                            <Users size={18} />
                          ) : (
                            <Check size={19} />
                          )}
                        </button>
                      </ClickSpark>
                    </div>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
        {ballot.phase === "idle" && (
          <button className="pass-button" onClick={() => next(true)}>
            Pass this card
            <ArrowRight size={15} />
          </button>
        )}
        <div className="game-reassurance">
          <LockKeyhole size={13} />
          No pressure. No penalties. A pass is always a pass.
        </div>
        <div className="people-row">
          {players.map((p, i) => (
            <span
              key={p}
              className={`people-pill ${p === player ? "current-player" : ""}`}
            >
              <span className={`tiny-avatar avatar-${i % 4}`}>
                {p[0].toUpperCase()}
              </span>
              {p}
            </span>
          ))}
        </div>
      </div>
      <Modal
        open={exitOpen}
        onOpenChange={setExitOpen}
        title="Take five?"
        description="Your place is saved on this device. The night can wait."
      >
        <div className="modal-button-row">
          <button
            className="button button-secondary"
            onClick={() => setExitOpen(false)}
          >
            Keep playing
          </button>
          <button className="button button-primary" onClick={onHome}>
            Back to the living room
            <ArrowRight size={17} />
          </button>
        </div>
      </Modal>
    </main>
  );
}
