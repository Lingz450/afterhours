import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  Copy,
  Link2,
  LockKeyhole,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { games } from "../data/prompts";
import type { OnlineState } from "../lib/use-online-room";
import { PrintedCard } from "./LandingCards";
import { ProfileAvatar } from "./ProfileSettings";

export function RoomWaiting({
  state,
  you,
  inviteUrl,
  copied,
  onCopy,
  onStart,
  pending,
  minimum,
}: {
  state: OnlineState;
  you: string;
  inviteUrl: string;
  copied: boolean;
  onCopy: () => void;
  onStart: () => void;
  pending: boolean;
  minimum: number;
}) {
  const reduced = useReducedMotion();
  const host = state.hostId === you;
  const ready = state.members.filter((member) => member.online).length;
  const remaining = Math.max(0, minimum - ready);
  const game = games.find((game) => game.id === state.mode);
  return (
    <motion.section
      className="online-waiting room-lounge"
      initial={reduced ? false : { opacity: 0.9, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="lounge-invite-side">
        <div className="lounge-heading">
          <h1>Your room’s open.</h1>
          <p>Send your friend a seat. They’ll sign in and meet you here.</p>
        </div>
        <div className="lounge-invitation">
          <div className="lounge-card-art" aria-hidden="true">
            <div className="lounge-card lounge-card-back">
              <PrintedCard game={state.mode === "mix" ? "never" : state.mode} />
            </div>
            <div className="lounge-card lounge-card-front">
              <PrintedCard game={state.mode === "mix" ? "truth" : state.mode} />
            </div>
          </div>
          <div className="lounge-invitation-copy">
            <span className="lounge-invitation-symbol">
              <Link2 size={20} />
            </span>
            <h2>One link. Your people.</h2>
            <p>
              {game?.name ?? "All four decks"}
              <span> · </span>
              {state.rounds} rounds<span> · </span>
              {state.heat === "afterdark"
                ? "After dark"
                : state.heat === "bold"
                  ? "Bold"
                  : "Chill"}
            </p>
          </div>
          <div className="online-invite lounge-copy">
            <label htmlFor="online-invite">Your private invitation</label>
            <div>
              <input
                id="online-invite"
                readOnly
                value={inviteUrl}
                onFocus={(event) => event.target.select()}
              />
              <button onClick={onCopy} aria-label="Copy room invitation">
                {copied ? <Check size={17} /> : <Copy size={17} />}
                <span>{copied ? "Copied" : "Copy link"}</span>
              </button>
            </div>
          </div>
          <p className="lounge-link-note">
            <LockKeyhole size={13} />
            Keep this link between the people you’re inviting.
          </p>
        </div>
        <div className="lounge-house-rule">
          <ShieldCheck size={17} />
          <p>
            <strong>Everyone signs in. Everyone gets a pass.</strong>
            <span>Only verified accounts can take a seat.</span>
          </p>
        </div>
      </div>
      <div className="online-roster lounge-roster">
        <div className="lounge-roster-heading">
          <h2>At the table</h2>
          <span>
            {state.members.length}
            <small>/12</small>
          </span>
        </div>
        <ul>
          <AnimatePresence initial={false}>
            {state.members.map((member) => (
              <motion.li
                layout="position"
                key={member.id}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{
                  duration: reduced ? 0 : 0.6,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <ProfileAvatar
                  profile={{
                    avatar: member.avatar ?? 0,
                    color: member.color ?? 0,
                  }}
                  size={42}
                />
                <div>
                  <strong>
                    {member.name}
                    {member.id === you && <small> you</small>}
                  </strong>
                  <span>
                    <i className={member.online ? "member-connected" : ""} />
                    {member.online ? "Connected" : "Away"}
                    <ShieldCheck size={12} />
                    Email verified
                  </span>
                </div>
                {member.id === state.hostId && (
                  <span className="online-host-label">Host</span>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {remaining > 0 && (
          <div className="lounge-empty-seat">
            <span>
              <UsersRound size={21} />
            </span>
            <div>
              <strong>
                {remaining === 1
                  ? "A seat for your friend"
                  : "A few seats to fill"}
              </strong>
              <p>
                {remaining} more signed-in{" "}
                {remaining === 1 ? "player" : "players"} before the first card.
              </p>
            </div>
          </div>
        )}
        <div className="lounge-ready">
          <div>
            <span>
              {ready >= minimum
                ? "Ready when you are"
                : `${ready} of ${minimum} ready`}
            </span>
            <span>{game?.min ?? 2}–12 players</span>
          </div>
          <div
            className="lounge-ready-track"
            role="progressbar"
            aria-label="Players ready to start"
            aria-valuemin={0}
            aria-valuemax={minimum}
            aria-valuenow={Math.min(ready, minimum)}
          >
            <motion.span
              initial={false}
              animate={{ width: `${Math.min(ready / minimum, 1) * 100}%` }}
              transition={{
                duration: reduced ? 0 : 0.7,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          </div>
        </div>
        {host ? (
          <button
            className="online-primary"
            disabled={pending || remaining > 0}
            onClick={onStart}
          >
            {pending ? "Starting…" : "Start together"}
            <ArrowRight size={17} />
          </button>
        ) : (
          <p className="lounge-host-note">
            Your host will deal the first card when everyone’s here.
          </p>
        )}
        {host && (
          <p className="lounge-start-note">
            {remaining > 0
              ? "Your friend can join from anywhere."
              : "You’re all here. Let the cards talk."}
          </p>
        )}
      </div>
    </motion.section>
  );
}
