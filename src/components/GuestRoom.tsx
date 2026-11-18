import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, ChevronLeft, LoaderCircle, Users } from "lucide-react";
import { games, heatLabels } from "../data/prompts";
import { useRoom } from "../lib/use-room";
import { ChatDock } from "./ChatDock";
import { Logo } from "./Lobby";
import { DeckArt, Star } from "./Art";
import type { PlayerProfile } from "../lib/profile";
import { ProfileAvatar } from "./ProfileSettings";

export function GuestRoom({
  id,
  onLeave,
  profile,
  onProfileNameChange,
  onEditProfile,
}: {
  id: string;
  onLeave: () => void;
  profile: PlayerProfile;
  onProfileNameChange: (name: string) => void;
  onEditProfile: () => void;
}) {
  const room = useRoom(id, undefined, profile, onProfileNameChange);
  const [name, setName] = useState("");
  const [chatOpen, setChatOpen] = useState(true);
  const game = games.find((g) => g.id === room.table?.game);
  return (
    <div className={chatOpen ? "table-with-chat" : ""}>
      <main
        id="main"
        className="game-page guest-page"
        style={
          { "--deck-color": game?.color ?? "#c0aff2" } as React.CSSProperties
        }
      >
        <header className="game-header">
          <button className="back-link" onClick={onLeave}>
            <ChevronLeft size={18} />
            <span>Leave the table</span>
          </button>
          <Logo onClick={onLeave} />
          <button
            className="profile-guest-button"
            onClick={onEditProfile}
            aria-label="Your profile"
          >
            <ProfileAvatar profile={profile} size={30} />
            <span>{profile.name || "Your profile"}</span>
          </button>
          <span className="guest-badge">
            <Users size={14} />
            GUEST AT THE TABLE
          </span>
        </header>
        {!room.name ? (
          <section className="guest-join">
            <span className="eyebrow">THERE’S A CHAIR FOR YOU</span>
            <h1>Come on in.</h1>
            <p>
              Pick a name. Follow the host’s cards.
              <br />
              Keep the conversation right here.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) room.setName(name);
              }}
            >
              <label htmlFor="guest-name" className="sr-only">
                Your chat name
              </label>
              <input
                id="guest-name"
                maxLength={20}
                autoComplete="nickname"
                placeholder="Your name or nickname"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="button button-primary" disabled={!name.trim()}>
                Pull up a chair
                <ArrowRight size={17} />
              </button>
            </form>
          </section>
        ) : room.table && game ? (
          <>
            <div className="round-progress">
              <span>
                <span className="live-dot" />
                {game.name.toUpperCase()}
              </span>
              <div className="progress-track">
                <motion.div
                  animate={{
                    width: `${((room.table.round - 1) / room.table.rounds) * 100}%`,
                  }}
                />
              </div>
              <span>
                ROUND {room.table.round} / {room.table.rounds}
              </span>
            </div>
            <div className="guest-table">
              <span className="eyebrow">
                {room.table.finished
                  ? "THE CARDS ARE DONE. THE CHAT ISN’T."
                  : `${heatLabels[room.table.heat].toUpperCase()} · THE HOST IS DEALING`}
              </span>
              <motion.section
                className="guest-card"
                key={`${room.table.round}-${!!room.table.prompt}-${room.table.finished}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="prompt-topline">
                  <span className="eyebrow">
                    {room.table.finished
                      ? "WHAT A NIGHT"
                      : (room.table.prompt?.kind.toUpperCase() ??
                        game.name.toUpperCase())}
                  </span>
                  <Star />
                </div>
                {room.table.finished ? (
                  <h1>
                    Same people.
                    <br />
                    New stories.
                  </h1>
                ) : room.table.prompt ? (
                  <>
                    <h1>{room.table.prompt.text}</h1>
                    {room.table.prompt.options && (
                      <div className="rather-options">
                        <span>{room.table.prompt.options[0]}</span>
                        <span className="rather-or">OR</span>
                        <span>{room.table.prompt.options[1]}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="guest-card-covered">
                    <DeckArt game={game.id} />
                    <h1>
                      A good story
                      <br />
                      is on its way.
                    </h1>
                    <p>The host will reveal the next card.</p>
                  </div>
                )}
                <span className="prompt-bottom">
                  {room.table.finished
                    ? "The side chat is still open."
                    : "Share your answer in the chat or leave a voice note."}
                </span>
              </motion.section>
              <p className="guest-caption">
                The host controls the cards and shared-device voting.
                <br />
                You’re here for the conversation.
              </p>
              <div className="people-row">
                {room.members.map((p, i) => (
                  <span key={p.id} className="people-pill">
                    <span className={`tiny-avatar avatar-${i % 4}`}>
                      {p.name[0].toUpperCase()}
                    </span>
                    {p.name}
                  </span>
                ))}
              </div>
            </div>
          </>
        ) : (
          <section className="guest-waiting">
            <LoaderCircle className="spin" size={25} />
            <h1>
              {room.status === "connecting"
                ? "Finding your people…"
                : "The room’s a little quiet."}
            </h1>
            <p>{room.error || "Pulling up a chair at the table."}</p>
            <button
              className="button button-secondary"
              onClick={room.reconnect}
            >
              Try the room again
              <ArrowRight size={17} />
            </button>
          </section>
        )}
      </main>
      {room.name && (
        <ChatDock room={room} defaultOpen onOpenChange={setChatOpen} />
      )}
    </div>
  );
}
