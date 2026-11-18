import { useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  CircleHelp,
  Coffee,
  Heart,
  LockKeyhole,
  Shuffle,
  Users,
} from "lucide-react";
import { games, prompts, type Mode } from "../data/prompts";
import type { Session } from "../lib/game";
import { DeckArt, Star } from "./Art";
import FlipCard from "./reactbits/FlipCard";
import Magnet from "./reactbits/Magnet";
import { BrandMark } from "./BrandMark";

export function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="wordmark" onClick={onClick} aria-label="Afterhours home">
      <BrandMark />
      afterhours<span className="wordmark-period">.</span>
    </button>
  );
}

function Hero({
  onStart,
  onPeek,
}: {
  onStart: () => void;
  onPeek: () => void;
}) {
  const reduced = useReducedMotion();
  return (
    <section className="hero" aria-labelledby="hero-heading">
      <motion.div
        className="hero-copy"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65 }}
      >
        <div className="hero-eyebrow">
          <span className="live-dot" />
          GOOD COMPANY. BETTER STORIES.
        </div>
        <h1 id="hero-heading">
          Good friends.
          <br />
          <span>Bad decisions.</span>
          <Star className="headline-star" />
        </h1>
        <p>
          The group chat could never.
          <br />
          Four games. A few confessions. One very good night.
        </p>
        <div className="hero-actions">
          <Magnet padding={35} maxOffset={5} magnetStrength={8}>
            <button className="button button-primary" onClick={onStart}>
              Start the night
              <ArrowUpRight size={21} />
            </button>
          </Magnet>
          <button className="button button-text" onClick={onPeek}>
            Take a peek
            <ArrowRight size={17} />
          </button>
        </div>
        <div className="hero-meta">
          <span>18+ only</span>
          <i />
          <span>2–12 players</span>
          <i />
          <span>No downloads</span>
        </div>
      </motion.div>
      <motion.div
        className="hero-stage"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.1 }}
      >
        <div className="orbit orbit-one" />
        <div className="orbit orbit-two" />
        <Star className="stage-star star-top" />
        <Star className="stage-star star-bottom" />
        <div className="mini-card mini-card-back">
          <span>
            NEVER HAVE
            <br />I EVER
          </span>
          <DeckArt game="never" />
          <small>WE LISTEN. WE JUDGE A LITTLE.</small>
        </div>
        <div className="mini-card mini-card-side">
          <Star />
          <span>
            GOOD
            <br />
            TIMES
            <br />
            AHEAD.
          </span>
          <small>AFTERHOURS SOCIAL CLUB</small>
        </div>
        <motion.div
          className="hero-front-card"
          animate={reduced ? {} : { y: [0, -9, 0], rotate: [-7, -5, -7] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        >
          <FlipCard
            width={244}
            height={326}
            radius={20}
            background="#f48b6d"
            color="#2c251f"
            tiltMax={9}
            hoverScale={1.035}
            ariaLabel="Flip the sample Truth or Dare card"
            front={
              <div className="sample-front">
                <div className="sample-brand">
                  <Star />
                  AFTERHOURS
                  <ArrowUpRight size={15} />
                </div>
                <div className="sample-name">
                  Truth
                  <br />
                  or dare<span>?</span>
                </div>
                <DeckArt game="truth" />
                <div className="sample-bottom">
                  <span>
                    A LITTLE HONESTY.
                    <br />A LITTLE AUDACITY.
                  </span>
                  <span>01 / 04</span>
                </div>
              </div>
            }
            back={
              <div className="sample-back">
                <span className="eyebrow">A LITTLE TRUTH</span>
                <p>
                  What’s a red flag you once convinced yourself was charming?
                </p>
                <span className="sample-back-hint">
                  Be honest. We’ve all been there.
                </span>
              </div>
            }
          />
        </motion.div>
        <div className="stage-note">
          <svg viewBox="0 0 58 40" aria-hidden="true">
            <path
              d="M4 35C26 39 48 27 48 5m-9 9 9-10 6 13"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          go on, flip me.
        </div>
        <div className="stage-stamp">
          <span>LESS SCROLLING</span>
          <Heart size={12} />
          <span>MORE STORIES</span>
        </div>
      </motion.div>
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
  return (
    <main id="main" className="main-shell">
      {session && !session.finished && (
        <motion.div
          className="resume-banner"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
        >
          <span>
            <span className="live-dot" />
            Your night’s still here.{" "}
            <span className="resume-detail">
              Round {session.round + 1} of {session.config.rounds} ·{" "}
              {session.config.players.length} people
            </span>
          </span>
          <button onClick={onResume}>
            Pick up where you left off
            <ArrowRight size={16} />
          </button>
        </motion.div>
      )}
      <Hero
        onStart={() => onStart("mix")}
        onPeek={() =>
          grid.current?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
      />
      <section
        className="decks-section"
        ref={grid}
        aria-labelledby="decks-heading"
      >
        <div className="section-top">
          <div>
            <span className="eyebrow section-eyebrow">THE LINEUP</span>
            <h2 id="decks-heading">
              Pick your kind of trouble<span>.</span>
            </h2>
          </div>
          <button className="how-link" onClick={onHelp}>
            <CircleHelp size={16} />
            How it works
          </button>
        </div>
        <div className="filter-bar">
          <div className="filter-tabs" role="group" aria-label="Filter games">
            {[
              ["all", "All games"],
              ["two", "Just the two of us"],
              ["crew", "The whole crew"],
            ].map(([value, label]) => (
              <button
                key={value}
                aria-pressed={filter === value}
                className={filter === value ? "active" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
                {filter === value && (
                  <motion.span
                    layoutId="filter-underline"
                    className="filter-underline"
                  />
                )}
              </button>
            ))}
          </div>
          <span className="decks-count">
            {prompts.length} original cards & counting
            <Star />
          </span>
        </div>
        <motion.div layout className="games-grid">
          <AnimatePresence mode="popLayout">
            {games
              .filter((g) => filter !== "two" || g.min === 2)
              .map((game, i) => (
                <motion.button
                  layout
                  key={game.id}
                  className="game-tile"
                  style={{ "--deck-color": game.color } as CSSProperties}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ delay: i * 0.045, duration: 0.35 }}
                  whileHover={{ y: -7 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onStart(game.id)}
                  aria-label={`Play ${game.name}`}
                >
                  <div className="tile-art">
                    <div className="tile-topline">
                      <span>{game.tag}</span>
                      <span className="tile-arrow">
                        <ArrowUpRight size={17} />
                      </span>
                    </div>
                    <h3>{game.short}</h3>
                    <DeckArt game={game.id} />
                    <span className="card-index">0{i + 1}</span>
                  </div>
                  <div className="tile-caption">
                    <strong>{game.tagline}</strong>
                    <span>
                      <Users size={13} />
                      {game.players} players
                    </span>
                  </div>
                </motion.button>
              ))}
          </AnimatePresence>
        </motion.div>
        <button className="mix-banner" onClick={() => onStart("mix")}>
          <div className="mix-icon">
            <Shuffle />
          </div>
          <span className="mix-copy">
            <strong>Can’t pick? Perfect.</strong>
            <span>Mix all the decks. Let the night do its thing.</span>
          </span>
          <span className="mix-cta">
            Mix it up
            <ArrowUpRight size={19} />
          </span>
          <Star className="mix-spark" />
        </button>
      </section>
      <section className="little-details">
        <div>
          <span className="small-icon">
            <LockKeyhole size={18} />
          </span>
          <strong>What’s said here, stays here.</strong>
          <p>Your stories are yours to share. Ask before retelling.</p>
        </div>
        <div>
          <span className="small-icon">
            <Coffee size={19} />
          </span>
          <strong>Good company is enough.</strong>
          <p>No drinks, downloads, or sign-ups required.</p>
        </div>
        <button onClick={onShelf}>
          <span className="small-icon">
            <Bookmark size={18} />
          </span>
          <strong>Some cards are keepers.</strong>
          <p>
            {favoritesCount
              ? `${favoritesCount} saved. Come back to your favourites.`
              : "Save a favourite. Or write one of your own."}
          </p>
          <ArrowUpRight className="detail-arrow" size={16} />
        </button>
      </section>
    </main>
  );
}
