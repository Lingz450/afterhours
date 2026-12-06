import { useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FreshDropNotice } from "./FreshDropNotice";
import {
  Globe,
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
import { games, type GameId, type Mode } from "../data/prompts";
import type { Session } from "../lib/game";
import Magnet from "./reactbits/Magnet";
import { BrandMark } from "./BrandMark";
import { CardScene, DeckInsignia, PrintedCard } from "./LandingCards";
import { SampleReveal } from "./SampleReveal";
import { ProfileAvatar } from "./ProfileSettings";
import { FlameFrame } from "./FlameFrame";
import { AICompanionBadge } from "./CompanionIdentity";

export function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="wordmark" onClick={onClick} aria-label="Afterhours home">
      <BrandMark />
      afterhours<span className="wordmark-period">.</span>
    </button>
  );
}

const soft = [0.16, 1, 0.3, 1] as const;
function RoomStory() {
  return (
    <section className="room-story" aria-labelledby="room-story-heading">
      <div className="room-story-visual" aria-hidden="true">
        <div className="chat-visual-orbit" />
        <div className="chat-visual-card">
          <FlameFrame game="truth" />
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
            One link. Two of you, or up to eight.
          </li>
        </ul>
        <span className="room-story-note">
          Online players sign in and pick from their own devices.
        </span>
      </div>
    </section>
  );
}

export function Lobby({
  onStart,
  onOnline,
  onCompanions,
  onHelp,
  onShelf,
  session,
  onResume,
  favoritesCount,
}: {
  onStart: (mode: Mode) => void;
  onOnline: () => void;
  onCompanions?: () => void;
  onHelp: () => void;
  onShelf: () => void;
  session: Session | null;
  onResume: () => void;
  favoritesCount: number;
}) {
  const [filter, setFilter] = useState("all");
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
                Twelve card games for adults, two to eight at a table.
                <br />
                Private answers, revealed together.
              </p>
              <div className="night-hero-actions">
                <Magnet padding={24} maxOffset={4} magnetStrength={8}>
                  <button
                    className="landing-primary"
                    onClick={() => onStart("mix")}
                  >
                    Invite someone
                    <span>
                      <ArrowUpRight size={20} />
                    </span>
                  </button>
                </Magnet>
                <button className="landing-peek" onClick={onOnline}>
                  Find a player
                  <Globe size={15} />
                </button>
              </div>
              <button
                className="companion-landing-entry"
                onClick={onCompanions}
              >
                <AICompanionBadge /> Play with an AI companion{" "}
                <ArrowRight size={15} />
              </button>
              <div className="hero-assurance">
                <span className="assurance-circles" aria-hidden="true">
                  <ProfileAvatar profile={{ avatar: 0, color: 0 }} size={32} />
                  <ProfileAvatar profile={{ avatar: 3, color: 1 }} size={32} />
                  <ProfileAvatar profile={{ avatar: 1, color: 3 }} size={32} />
                </span>
                <span>
                  Your people. Your pace.
                  <br />
                  <b>2–8 players · Verified accounts</b>
                </span>
              </div>
            </motion.div>
          </div>
          <CardScene />
        </div>
      </section>
      <section className="collection-section" aria-labelledby="decks-heading">
        <div className="collection-heading">
          <div>
            <h2 id="decks-heading">
              Pick your kind
              <br />
              of conversation.
            </h2>
          </div>
          <div>
            <p>
              Twelve ways to play.
              <br />A few unfamiliar sides of your person.
            </p>
            <button className="landing-text-button" onClick={onHelp}>
              How it works
              <CircleHelp size={16} />
            </button>
          </div>
        </div>
        <FreshDropNotice />
        <div className="collection-filter">
          <div role="group" aria-label="Filter games">
            {[
              ["all", "All games"],
              ["together", "Answer together"],
              ["guess", "Guess each other"],
              ["turns", "Take turns"],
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
        </div>
        <motion.div layout className="collection-grid">
          <AnimatePresence mode="popLayout">
            {games
              .filter(
                (g) =>
                  filter === "all" ||
                  (filter === "together" &&
                    [
                      "never",
                      "rather",
                      "likely",
                      "together",
                      "bothsides",
                      "takes",
                      "meld",
                      "rank",
                    ].includes(g.id)) ||
                  (filter === "guess" &&
                    ["lies", "knowme", "whosaid"].includes(g.id)) ||
                  (filter === "turns" && g.id === "truth"),
              )
              .map((game, i) => (
                <motion.button
                  layout
                  key={game.id}
                  className={`collection-item collection-${game.id}`}
                  style={{ "--deck-color": game.color } as CSSProperties}
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: soft }}
                  onClick={() => onStart(game.id)}
                  aria-label={`Play ${game.name}`}
                >
                  <div className="collection-art">
                    <span className="collection-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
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
                      {["lies", "knowme", "whosaid"].includes(game.id)
                        ? "Guess each other"
                        : game.id === "truth"
                          ? "Take turns"
                          : "Answer together"}
                      <Users size={12} />
                    </span>
                  </div>
                </motion.button>
              ))}
          </AnimatePresence>
          {filter === "all" && (
            <button
              className="collection-item collection-mix-tile"
              aria-label="Play Mix all twelve"
              onClick={() => onStart("mix")}
            >
              <div className="collection-art">
                <span className="collection-number">
                  {String(games.length + 1).padStart(2, "0")}
                </span>
                <div className="mix-tile-face">
                  <small>afterhours.</small>
                  <strong>
                    All twelve.
                    <br />
                    One night.
                  </strong>
                  <Shuffle size={42} />
                  <small>First Deal ’ Chill ’ 8 rounds</small>
                </div>
                <span className="collection-open">
                  <ArrowUpRight size={20} />
                </span>
              </div>
              <div className="collection-caption">
                <div>
                  <h3>Mix all twelve</h3>
                  <p>Can’t pick? Start with First Deal.</p>
                </div>
                <span>All ways to play</span>
              </div>
            </button>
          )}
        </motion.div>
      </section>
      <SampleReveal onStart={() => onStart("mix")} />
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
          Invite someone
          <span>
            <ArrowUpRight size={20} />
          </span>
        </button>
        <button className="finale-shelf" onClick={onShelf}>
          <Bookmark size={15} />
          {favoritesCount
            ? `${favoritesCount} ${favoritesCount === 1 ? "card" : "cards"} worth keeping`
            : "Your card collection · on this device"}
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
