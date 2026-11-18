import { useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  CircleHelp,
  LockKeyhole,
  MessageCircle,
  Mic,
  Play,
  Plus,
  Shuffle,
  Users,
} from "lucide-react";
import { games, prompts, type GameId, type Mode } from "../data/prompts";
import type { Session } from "../lib/game";
import Magnet from "./reactbits/Magnet";
import { BrandMark } from "./BrandMark";
import { CardScene, DeckInsignia, PrintedCard } from "./LandingCards";

export function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="wordmark" onClick={onClick} aria-label="Afterhours home">
      <BrandMark />
      afterhours<span className="wordmark-period">.</span>
    </button>
  );
}

const soft = [0.16, 1, 0.3, 1] as const;
const pool = {
  truth: prompts.filter(
    (p) => p.kind === "truth" && p.heat === "bold" && !p.adult,
  ),
  never: prompts.filter(
    (p) => p.kind === "never" && p.heat === "bold" && !p.adult,
  ),
  rather: prompts.filter(
    (p) => p.kind === "rather" && p.heat === "bold" && !p.adult,
  ),
};

function QuestionPreview() {
  const [kind, setKind] = useState<keyof typeof pool>("truth");
  const [index, setIndex] = useState(0);
  const card = pool[kind][index % pool[kind].length];
  return (
    <section
      className="conversation-section"
      aria-labelledby="conversation-heading"
    >
      <motion.div
        className="conversation-copy"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.9, ease: soft }}
      >
        <h2 id="conversation-heading">
          You think you
          <br />
          know your people.
        </h2>
        <p>
          Then someone turns a card.
          <br />
          And suddenly, there’s a story you’ve never heard.
        </p>
        <div
          className="preview-tabs"
          role="group"
          aria-label="Sample card type"
        >
          {(
            [
              ["truth", "A little truth"],
              ["never", "A confession"],
              ["rather", "A hard choice"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              aria-pressed={kind === value}
              onClick={() => {
                setKind(value);
                setIndex(0);
              }}
            >
              {label}
              <ArrowUpRight size={13} />
            </button>
          ))}
        </div>
        <span className="preview-footnote">
          Real cards from the collection. Try a few.
        </span>
      </motion.div>
      <div className={`question-preview question-${kind}`}>
        <div className="question-preview-top">
          <span>afterhours.</span>
          <span>
            {kind === "never"
              ? "NEVER HAVE I EVER"
              : kind === "rather"
                ? "WOULD YOU RATHER"
                : "THE TRUTH"}
          </span>
        </div>
        <div
          className="question-preview-content"
          aria-live="polite"
          aria-atomic="true"
        >
          <AnimatePresence mode="wait">
            <motion.p
              key={card.id}
              initial={{ opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -7 }}
              transition={{ duration: 0.35, ease: soft }}
            >
              {card.options ? (
                <>
                  {card.options[0]}
                  <span className="preview-or">or</span>
                  {card.options[1]}?
                </>
              ) : (
                card.text
              )}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="question-preview-bottom">
          <span>THE FLOOR IS YOURS.</span>
          <button onClick={() => setIndex((i) => i + 1)}>
            Another card
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}

function RoomStory() {
  return (
    <section className="room-story" aria-labelledby="room-story-heading">
      <div className="room-story-visual" aria-hidden="true">
        <div className="chat-visual-orbit" />
        <div className="chat-visual-card">
          <span>THE TRUTH</span>
          <p>
            So… who made
            <br />
            the first move?
          </p>
          <DeckInsignia game="truth" />
        </div>
        <motion.div
          className="chat-visual-message chat-message-one"
          initial={{ opacity: 0, y: 20, rotate: -3 }}
          whileInView={{ opacity: 1, y: 0, rotate: -3 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <span className="chat-demo-avatar">M</span>
          <span>
            <b>Maya</b>I knew this card was coming 😭
          </span>
        </motion.div>
        <motion.div
          className="chat-visual-message chat-message-two"
          initial={{ opacity: 0, y: 20, rotate: 3 }}
          whileInView={{ opacity: 1, y: 0, rotate: 3 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <span className="chat-demo-avatar">J</span>
          <span>
            <b>Jules</b>
            <span className="demo-voice">
              <span className="demo-play">
                <Play size={11} fill="currentColor" />
              </span>
              <span className="demo-wave">
                {[8, 16, 10, 22, 30, 17, 25, 12, 21, 30, 14, 22, 10, 16, 7].map(
                  (h, i) => (
                    <i key={i} style={{ height: h }} />
                  ),
                )}
              </span>
              <small>0:12</small>
            </span>
          </span>
        </motion.div>
        <span className="chat-visual-label">ILLUSTRATIVE SIDE CHAT</span>
      </div>
      <div className="room-story-copy">
        <h2 id="room-story-heading">
          Same night.
          <br />
          Different places.
        </h2>
        <p>
          At the same table or miles apart. Share the room link, follow the
          cards, and keep talking in the side chat.
        </p>
        <ul>
          <li>
            <MessageCircle size={17} />
            Text the room without leaving the game.
          </li>
          <li>
            <Mic size={17} />
            Say it your way with voice notes.
          </li>
          <li>
            <Users size={17} />
            One link. Up to twelve people.
          </li>
        </ul>
        <span className="room-story-note">
          The host deals. Shared-device votes stay on the host’s phone.
        </span>
      </div>
    </section>
  );
}

export function Lobby({
  onStart,
  onHelp,
  onShelf,
  session,
  onResume,
  favoritesCount,
}: {
  onStart: (mode: Mode) => void;
  onHelp: () => void;
  onShelf: () => void;
  session: Session | null;
  onResume: () => void;
  favoritesCount: number;
}) {
  const [filter, setFilter] = useState("all");
  const grid = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const peek = () =>
    grid.current?.scrollIntoView({
      behavior: reduced ? "instant" : "smooth",
      block: "start",
    });
  return (
    <main id="main" className="landing-main">
      {session && !session.finished && (
        <div className="landing-resume">
          <span>
            <span className="live-dot" />
            Your night’s still here.{" "}
            <small>
              Round {session.round + 1} of {session.config.rounds}
            </small>
          </span>
          <button onClick={onResume}>
            Pick up where you left off
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      <section className="night-hero" aria-labelledby="hero-heading">
        <div className="hero-topline">
          <span>
            <span className="landing-live" />
            GOOD COMPANY. NO SMALL TALK.
          </span>
          <span>
            THE ADULT PARTY GAME <span className="outline-age">18+</span>
          </span>
        </div>
        <div className="night-hero-body">
          <div className="night-hero-copy">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, ease: soft }}
            >
              <h1 id="hero-heading">
                Stay a little
                <br />
                <em>longer.</em>
              </h1>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2, ease: soft }}
            >
              <p>
                Four party games for grown-ups.
                <br />
                See where the conversation goes.
              </p>
              <div className="night-hero-actions">
                <Magnet padding={24} maxOffset={4} magnetStrength={8}>
                  <button
                    className="landing-primary"
                    onClick={() => onStart("mix")}
                  >
                    Start the night
                    <span>
                      <ArrowUpRight size={20} />
                    </span>
                  </button>
                </Magnet>
                <button className="landing-peek" onClick={peek}>
                  Explore the decks
                  <ArrowDown size={15} />
                </button>
              </div>
              <div className="hero-assurance">
                <span className="assurance-circles">
                  <i>A</i>
                  <i>J</i>
                  <i>YOU</i>
                </span>
                <span>
                  Your people. Your pace.
                  <br />
                  <b>2–12 players · No sign-up</b>
                </span>
              </div>
            </motion.div>
          </div>
          <CardScene />
        </div>
        <div className="hero-bottomline">
          <span>FOR CLOSE FRIENDS & UNEXPECTED CONFESSIONS</span>
          <button onClick={peek}>
            SCROLL TO GET INTO IT
            <ArrowDown size={14} />
          </button>
          <span>PLAY CHILL. GET BOLD. GO DEEPER.</span>
        </div>
      </section>
      <div
        className="landing-ticker"
        aria-label="Four games, 1,620 original cards, no downloads"
      >
        <span>Four ways to play</span>
        <i />
        <span>{prompts.length.toLocaleString()} original cards</span>
        <i />
        <span>Zero downloads</span>
        <i />
        <span>All the good stories</span>
        <i />
      </div>
      <section
        className="collection-section"
        ref={grid}
        aria-labelledby="decks-heading"
      >
        <div className="collection-heading">
          <div>
            <h2 id="decks-heading">
              Pick your kind
              <br />
              of trouble.
            </h2>
          </div>
          <div>
            <p>
              Four familiar games.
              <br />A few unfamiliar sides of your friends.
            </p>
            <button className="landing-text-button" onClick={onHelp}>
              How it works
              <CircleHelp size={16} />
            </button>
          </div>
        </div>
        <div className="collection-filter">
          <div role="group" aria-label="Filter games">
            {[
              ["all", "All games"],
              ["two", "Just the two of us"],
              ["crew", "The whole crew"],
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
                {filter === value && (
                  <motion.span layoutId="collection-filter" />
                )}
              </button>
            ))}
          </div>
          <span>THE NIGHT IS YOURS TO MAKE.</span>
        </div>
        <motion.div layout className="collection-grid">
          <AnimatePresence mode="popLayout">
            {games
              .filter((g) => filter !== "two" || g.min === 2)
              .map((game, i) => (
                <motion.button
                  layout
                  key={game.id}
                  className={`collection-item collection-${game.id}`}
                  style={{ "--deck-color": game.color } as CSSProperties}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.65, ease: soft }}
                  onClick={() => onStart(game.id)}
                  aria-label={`Play ${game.name}`}
                >
                  <div className="collection-art">
                    <span className="collection-number">0{i + 1}</span>
                    <div className="collection-pack">
                      <span className="pack-edge edge-one" />
                      <span className="pack-edge edge-two" />
                      <PrintedCard game={game.id as GameId} />
                    </div>
                    <span className="collection-open">
                      <ArrowUpRight size={20} />
                    </span>
                  </div>
                  <div className="collection-caption">
                    <div>
                      <h3>{game.name}</h3>
                      <p>{game.tagline}</p>
                    </div>
                    <span>
                      {game.players}
                      <Users size={12} />
                    </span>
                  </div>
                </motion.button>
              ))}
          </AnimatePresence>
        </motion.div>
        <button className="collection-mix" onClick={() => onStart("mix")}>
          <span className="mix-new-icon">
            <Shuffle size={20} />
          </span>
          <span>
            Can’t pick? <b>Let the night decide.</b>
          </span>
          <span>
            Shuffle all four
            <ArrowUpRight size={19} />
          </span>
        </button>
      </section>
      <QuestionPreview />
      <RoomStory />
      <section className="house-section" aria-labelledby="house-heading">
        <div>
          <LockKeyhole size={22} aria-hidden="true" />
        </div>
        <h2 id="house-heading">
          What happens afterhours
          <br />
          stays afterhours.
        </h2>
        <p>
          Keep the stories in the room. Ask before sharing.
          <br />
          And if a card isn’t for you? A pass is always a pass.
        </p>
        <button className="landing-text-button" onClick={onHelp}>
          The house rules
          <ArrowUpRight size={17} />
        </button>
        <div className="house-promises">
          <span>
            <Check size={14} />
            No pressure
          </span>
          <span>
            <Check size={14} />
            No penalties
          </span>
          <span>
            <Check size={14} />
            No explanations needed
          </span>
        </div>
      </section>
      <section className="landing-finale">
        <h2>
          A good night starts
          <br />
          with one card.
        </h2>
        <button className="landing-primary" onClick={() => onStart("mix")}>
          Deal us in
          <span>
            <ArrowUpRight size={20} />
          </span>
        </button>
        <button className="finale-shelf" onClick={onShelf}>
          <Bookmark size={15} />
          {favoritesCount
            ? `${favoritesCount} ${favoritesCount === 1 ? "card" : "cards"} worth keeping`
            : "Got an inside joke? Make it a card."}
          <Plus size={14} />
        </button>
        <svg className="finale-mark" viewBox="0 0 1200 220" aria-hidden="true">
          <text
            x="0"
            y="190"
            fontFamily="Manrope Variable, sans-serif"
            fontWeight="800"
            fontSize="220"
            letterSpacing="-8"
            fill="currentColor"
          >
            afterhours.
          </text>
        </svg>
      </section>
    </main>
  );
}
