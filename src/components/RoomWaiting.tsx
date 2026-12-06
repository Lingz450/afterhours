import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  Copy,
  Link2,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { games } from "../data/prompts";
import type { OnlineState } from "../lib/use-online-room";
import { PrintedCard } from "./LandingCards";
import { ProfileAvatar } from "./ProfileSettings";
import { CompanionName } from "./CompanionIdentity";

export function RoomWaiting({
  state,
  you,
  inviteUrl,
  copied,
  onCopy,
  onStart,
  pending,
  minimum,
  canInvite,
}: {
  state: OnlineState;
  you: string;
  inviteUrl: string;
  copied: boolean;
  onCopy: () => void;
  onStart: () => void;
  pending: boolean;
  minimum: number;
  canInvite: boolean;
}) {
  const reduced = useReducedMotion();
  const host = state.hostId === you;
  const ready = state.members.length;
  const game = games.find((game) => game.id === state.mode);
  // Some games set their own size: Both Sides is exactly two, and Who Said It?
  // needs at least three.
  const needs = Math.max(minimum, game?.min ?? minimum);
  const capacity = game?.max ?? state.capacity ?? 8;
  const twoOnly = capacity === 2;
  const remaining = Math.max(0, needs - ready);
  const startable = ready >= needs && ready <= capacity;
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
          <p>
            {canInvite
              ? ready < minimum
                ? "Send the link to the people you want at the table. They’ll sign in and meet you here."
                : `Anyone with the link can still join, up to ${capacity} players.`
              : "Your seats are saved. Meet here when everyone’s ready."}
          </p>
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
              {canInvite ? <Link2 size={20} /> : <UsersRound size={20} />}
            </span>
            <h2>
              {canInvite
                ? "One link. Your people."
                : ready === 2
                  ? "Your table. Just you two."
                  : "Your table. Everyone’s here."}
            </h2>
            <p>
              {game?.name ?? "A mix of games"}
              <span> · </span>
              {state.rounds} rounds<span> · </span>
              {state.heat === "afterdark"
                ? "After dark"
                : state.heat === "bold"
                  ? "Bold"
                  : "Chill"}
            </p>
          </div>
          {canInvite && (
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
          )}
        </div>
      </div>
      <div className="online-roster lounge-roster">
        <div className="lounge-roster-heading">
          <h2>At the table</h2>
          <span
            aria-label={`${state.members.length} of ${capacity} seats taken`}
          >
            {state.members.length}
            <small>/{capacity}</small>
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
                    photo: member.photo,
                    avatar: member.avatar ?? 0,
                    color: member.color ?? 0,
                  }}
                  size={42}
                />
                <div>
                  <strong>
                    <CompanionName person={member} />
                    {member.id === you && <small> you</small>}
                  </strong>
                  <span>
                    <i className={member.online ? "member-connected" : ""} />
                    {member.isCompanion ? (
                      state.companion?.status === "thinking" ? (
                        "Thinking…"
                      ) : (
                        "AI character"
                      )
                    ) : (
                      <>
                        {member.online ? "Connected" : "Away"}
                        <ShieldCheck size={12} /> Email verified
                      </>
                    )}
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
              <p>Each player joins with their own verified account.</p>
            </div>
          </div>
        )}
        <div className="lounge-ready">
          <div>
            <span>
              {ready >= needs
                ? "Ready when you are"
                : `${ready} of ${needs} joined`}
            </span>
            <span>
              {twoOnly ? "2 players" : `${needs}–${capacity} players`}
            </span>
          </div>
          <div
            className="lounge-ready-track"
            role="progressbar"
            aria-label="Players joined"
            aria-valuemin={0}
            aria-valuemax={needs}
            aria-valuenow={Math.min(ready, needs)}
          >
            <motion.span
              initial={false}
              animate={{ width: `${Math.min(ready / needs, 1) * 100}%` }}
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
            disabled={pending || !startable}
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
              : canInvite
                ? "Start whenever you like, or wait for more to join with the link."
                : "You’re all here. Let the cards talk."}
          </p>
        )}
        {state.mode === "mix" && ready > 2 && (
          <p className="lounge-start-note">
            Both Sides is for two, so it sits out while three or more play.
          </p>
        )}
        {state.mode === "mix" && ready < 3 && (
          <p className="lounge-start-note">
            Who Said It? joins the mix once three of you are here.
          </p>
        )}
        {state.mode === "whosaid" && ready < 3 && (
          <p className="lounge-start-note">
            Who Said It? needs at least three players.
          </p>
        )}
      </div>
    </motion.section>
  );
}
