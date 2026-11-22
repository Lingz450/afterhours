import { useEffect, useState } from "react";
import type { OnlineState } from "../lib/use-online-room";
import { onlineRequest } from "../lib/account";
import { ProfileAvatar } from "./ProfileSettings";
import { games, type Mode } from "../data/prompts";
import { NextGame } from "./NextGame";
import { ThemedSelect } from "./ThemedSelect";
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
  const [choice, setChoice] = useState<boolean | null>(null),
    [formed, setFormed] = useState(false),
    [error, setError] = useState("");
  // Regulars, "play again sometime" and a dealt-again table belong to two
  // people. At a bigger table the night just ends, and the host can carry on.
  const pairNight = state.members.length === 2;
  const peer = pairNight
      ? state.members.find((m) => m.id !== state.you)
      : undefined,
    x = state.product;
  const peerId = peer?.id;
  const [nextMode, setNextMode] = useState<Mode>(
    state.product?.rematchMode ?? state.mode,
  );
  useEffect(() => {
    if (!x?.nightId || !peerId) return;
    let alive = true;
    const poll = () =>
      void onlineRequest("/api/online/community")
        .then((data) => {
          if (!alive) return;
          setFormed(
            data.regulars.some(
              (r: { player: { id: string } }) => r.player.id === peerId,
            ),
          );
          setChoice(
            data.nights.find((n: { id: string }) => n.id === x.nightId)
              ?.yourChoice ?? null,
          );
        })
        .catch(() => {});
    poll();
    const timer = setInterval(poll, 10000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [x?.nightId, peerId]);
  const vote = async (yes: boolean) => {
    setError("");
    try {
      const data = await onlineRequest("/api/online/community", {
        action: "regular-choice",
        nightId: x?.nightId,
        yes,
      });
      setChoice(yes);
      setFormed(
        data.regulars.some(
          (r: { player: { id: string } }) => r.player.id === peer?.id,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    }
  };
  return (
    <section className="night-end">
      <span className="eyebrow">
        {pairNight ? "One for you two" : "One for the table"}
      </span>
      <div className="night-end-people">
        {state.members.map((m) => (
          <ProfileAvatar
            key={m.id}
            profile={{
              photo: m.photo,
              avatar: m.avatar ?? 0,
              color: m.color ?? 0,
            }}
            size={56}
          />
        ))}
      </div>
      <h1>That’s the night.</h1>
      <p>
        {state.exhausted
          ? pairNight
            ? "This deck is all told for you two. Pick a fresh deck below at the same mood."
            : "This deck is all told for this table. Pick a fresh deck below at the same mood."
          : "A few new stories. Good company."}
      </p>
      {x?.recap && (
        <ul className="night-recap">
          <li>
            {x.recap.rounds} completed rounds · {x.recap.games.length} games
          </li>
          {x.recap.together > 0 && (
            <li>
              {x.recap.matches} shared answers in {x.recap.together} We Belong
              Together rounds
            </li>
          )}
          {(x.recap.melds ?? 0) > 0 && (
            <li>
              {x.recap.meldMatches ?? 0} matches in {x.recap.melds} Mind Meld
              rounds
            </li>
          )}
          {x.recap.guesses > 0 && (
            <li>
              {x.recap.correct} correct guesses in {x.recap.guesses} guessing
              rounds
            </li>
          )}
        </ul>
      )}
      <p>
        Your answers and conversation stay in this temporary room. This recap
        contains no answers or pass counts.
      </p>
      {error && <p role="alert">{error}</p>}
      {!pairNight ? null : formed ? (
        <div className="regular-formed" role="status">
          <h2>You’re Regulars.</h2>
          <p>Find {peer?.name} in Your people to deal again or pick a night.</p>
          <button className="online-primary" onClick={onPeople}>
            Your people & planned nights
          </button>
        </div>
      ) : (
        <div className="regular-question">
          <h2>Play again sometime?</h2>
          <p>
            Your person only finds out if you both say yes. You can choose from
            Recent nights for seven days.
          </p>
          <button
            aria-pressed={choice === true}
            onClick={() => void vote(true)}
          >
            Yes, keep in touch
          </button>
          <button
            aria-pressed={choice === false}
            onClick={() => void vote(false)}
          >
            Not tonight
          </button>
          {choice !== null && (
            <p role="status">Your private choice is saved.</p>
          )}
        </div>
      )}
      {pairNight && (
        <div className="night-rematch">
          <h2>Still here for another eight?</h2>
          <p>
            A new room opens only when you both choose it. A lone yes or no
            stays private. Choose the same deck to meet at the next table; the
            mood stays the same.
          </p>
          <div className="themed-field">
            <span>Next deck</span>
            <ThemedSelect
              label="Next deck"
              value={nextMode}
              disabled={pending}
              onChange={(mode) => {
                setNextMode(mode as Mode);
                if (x?.rematchYours) void action("rematch", { yes: false });
              }}
              options={[
                { value: "mix", label: "A little of everything" },
                ...games.map((g) => ({ value: g.id, label: g.name })),
              ]}
            />
          </div>
          <button
            className="online-primary"
            disabled={pending || x?.rematchYours}
            onClick={() =>
              void action("rematch", { yes: true, mode: nextMode })
            }
          >
            {x?.rematchYours ? "Your yes is saved" : "Play another 8"}
          </button>
          {x?.rematchYours && (
            <button
              className="account-text-button"
              onClick={() => void action("rematch", { yes: false })}
            >
              Change my mind
            </button>
          )}
        </div>
      )}
      <fieldset className="night-pulse">
        <legend>
          How was this night? Optional, counted without your name.
        </legend>
        {(["good", "okay", "not-for-me"] as const).map((r) => (
          <button
            key={r}
            disabled={pending}
            onClick={() => void action("rate-night", { rating: r })}
          >
            {r === "good"
              ? "A good night"
              : r === "okay"
                ? "It was okay"
                : "Not for me"}
          </button>
        ))}
      </fieldset>
      {state.you === state.hostId && (
        <section className="night-rematch">
          <h2>Keep this room</h2>
          <p>
            Keep your conversation and seats. The next game opens in the lounge
            so you can see its settings before starting.
          </p>
          <NextGame state={state} action={action} pending={pending} />
        </section>
      )}
      {state.you !== state.hostId && !pairNight && (
        <p className="online-finished-wait" role="status">
          Your host can set up another game for everyone at this table. You’re
          still in the room, and the chat is right here.
        </p>
      )}
      <button className="account-text-button" onClick={onLeave}>
        Done for tonight
      </button>
    </section>
  );
}
