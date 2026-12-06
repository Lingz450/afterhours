import type { OnlineState } from "../lib/use-online-room";
import { CompanionName } from "./CompanionIdentity";
import { NextGame } from "./NextGame";

export function NightEnd({
  state,
  action,
  pending,
  onLeave,
  onPeople,
}: {
  state: OnlineState;
  action: (name: string, input?: unknown) => Promise<boolean>;
  pending: boolean;
  onLeave: () => void;
  onPeople: () => void;
}) {
  const host = state.you === state.hostId;
  const hostName =
    state.members.find((m) => m.id === state.hostId)?.name ?? "your host";
  return (
    <section
      className="night-end night-end-short"
      aria-labelledby="night-end-heading"
    >
      <header className="night-end-heading">
        <span className="eyebrow">Keep the conversation going</span>
        <h1 id="night-end-heading">Play on.</h1>
        <p>
          {state.exhausted
            ? "Pick a fresh deck for the next game."
            : "Same room. A fresh game whenever you’re ready."}
        </p>
        {state.members
          .filter((m) => m.isCompanion)
          .map((m) => (
            <p key={m.id}>
              At your table: <CompanionName person={m} />
            </p>
          ))}
      </header>
      {host ? (
        <NextGame state={state} action={action} pending={pending} />
      ) : (
        <p className="night-end-wait" role="status">
          Waiting for {hostName} to choose the next game. Your chat is still
          here.
        </p>
      )}
      <nav className="night-end-actions" aria-label="After the game">
        <button className="account-text-button" onClick={onPeople}>
          Your people &amp; planned nights
        </button>
        <button className="account-text-button" onClick={onLeave}>
          Done for tonight
        </button>
      </nav>
    </section>
  );
}
