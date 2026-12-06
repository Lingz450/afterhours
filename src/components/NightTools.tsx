import { useEffect, useRef, useState } from "react";
import type { OnlineState } from "../lib/use-online-room";
import { readLocal, writeLocal } from "../lib/storage";
import type { Heat } from "../data/prompts";
import { ThemedSelect } from "./ThemedSelect";
export type ChatIntent = { mode: "text" | "voice"; key: number };
export function NightTools({
  state,
  action,
  pending,
  onChat,
}: {
  state: OnlineState;
  action: (name: string, input?: unknown) => Promise<boolean>;
  pending: boolean;
  onChat: (mode: "text" | "voice") => void;
}) {
  const [mood, setMood] = useState(false),
    [heat, setHeat] = useState<Heat>(state.heat),
    [deep, setDeep] = useState(state.deep),
    [sound, setSound] = useState(() =>
      readLocal("sound", false, (v) => typeof v === "boolean"),
    );
  const x = state.product,
    seen = useRef(new Set<string>()),
    previous = useRef("");
  const reveal = state.phase === "reveal";
  useEffect(() => {
    const key = `${state.id}:${state.round}:${reveal ? "reveal" : state.yourAnswer ? "lock" : "deal"}`;
    if (!previous.current) {
      previous.current = key;
      seen.current.add(key);
      return;
    }
    if (seen.current.has(key)) return;
    seen.current.add(key);
    previous.current = key;
    if (!sound) return;
    try {
      const ctx = new AudioContext(),
        osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = reveal
        ? state.outcome?.matched
          ? 660
          : 520
        : state.yourAnswer
          ? 330
          : 240;
      gain.gain.setValueAtTime(0.025, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
      osc.onended = () => void ctx.close();
    } catch {
      /* Sound is optional. */
    }
  }, [
    state.id,
    state.round,
    state.yourAnswer,
    reveal,
    sound,
    state.outcome?.matched,
  ]);
  if (!x || x.version < 3) return null;
  // Who is playing this round. Someone who joined during it watches, and plays
  // from the next card.
  const players = state.players ?? state.members.map((m) => m.id);
  const watching = !players.includes(state.you);
  const crowd = players.length > 2;
  const passed =
    state.outcome?.passed ??
    (crowd
      ? state.choices.length > 0 &&
        state.choices.every((c) => c.answer.type === "pass")
      : state.choices.some((c) => c.answer.type === "pass"));
  // "Same" is for an answer someone else at the table also gave.
  const mine = state.choices.find((c) => c.id === state.you)?.answer;
  const same =
    mine?.type === "choice" &&
    state.choices.some(
      (c) =>
        c.id !== state.you &&
        c.answer.type === "choice" &&
        c.answer.value === mine.value,
    );
  // When everyone chose differently there is a follow-up to flip over.
  const different =
    new Set(
      state.choices
        .filter((c) => c.answer.type === "choice")
        .map((c) => c.answer.value),
    ).size > 1;
  // "Tell me more" goes to the person a card is about, so in a bigger room it
  // is offered only where there is one (and not to that person themselves).
  const canAsk =
    !crowd ||
    (["truth", "lies", "knowme"].includes(state.game) &&
      state.turnId !== state.you);
  const who = (id?: string) =>
    (state.members.find((m) => m.id === id)?.name ?? "Your person") +
    (state.members.find((m) => m.id === id)?.isCompanion
      ? " (AI companion)"
      : "");
  return (
    <section className="night-tools">
      <div
        className="night-strip"
        aria-label={`Round ${state.round} of ${state.rounds}; final card is Last call`}
      >
        {Array.from({ length: state.rounds }, (_, i) => (
          <span
            key={i}
            aria-current={i + 1 === state.round ? "step" : undefined}
            className={i + 1 <= state.round ? "is-dealt" : ""}
          >
            {i + 1 === state.rounds ? "LC" : i + 1}
          </span>
        ))}
      </div>
      <div className="night-utility">
        <button
          className="account-text-button"
          onClick={() => setMood((v) => !v)}
        >
          Mood ·{" "}
          {state.heat === "afterdark"
            ? "After dark"
            : state.heat === "bold"
              ? "Bold"
              : "Chill"}
        </button>
        <label>
          <input
            type="checkbox"
            checked={sound}
            onChange={(e) => {
              setSound(e.target.checked);
              writeLocal("sound", e.target.checked);
            }}
          />
          Soft sounds
        </label>
        <button className="account-text-button" onClick={() => onChat("text")}>
          Reply to this card
        </button>
      </div>
      {mood && (
        <div className="mood-controls">
          <div className="themed-field">
            <span>Mood</span>
            <ThemedSelect
              label="Mood"
              value={heat}
              onChange={(next) => setHeat(next as Heat)}
              options={[
                { value: "chill", label: "Chill" },
                { value: "bold", label: "Bold" },
                { value: "afterdark", label: "After dark" },
              ]}
            />
          </div>
          <label>
            <input
              type="checkbox"
              checked={deep}
              onChange={(e) => setDeep(e.target.checked)}
            />
            Go deeper
          </label>
          <p>
            {crowd
              ? "Anyone can keep it lighter. Going further needs everyone. Changes apply to the next card."
              : "Either person can keep it lighter. Going further needs both of you. Changes apply to the next card."}
          </p>
          <button
            className="online-primary"
            disabled={pending}
            onClick={() =>
              void action("mood", { round: state.round, heat, deep }).then(
                (ok) => {
                  if (ok) setMood(false);
                },
              )
            }
          >
            Set the mood
          </button>
        </div>
      )}
      {x.moodNotice && <p role="status">{x.moodNotice}</p>}
      {x.moodProposal && (
        <aside className="mood-proposal">
          <p>
            Try{" "}
            {x.moodProposal.heat === "afterdark"
              ? "After dark"
              : x.moodProposal.heat === "bold"
                ? "Bold"
                : "Chill"}
            {x.moodProposal.deep ? " with Go deeper" : ""} next?
          </p>
          {watching ? (
            <p>You’ll be able to vote from the next card.</p>
          ) : x.moodProposal.voted ? (
            <p>
              Your choice is saved. The mood changes only if{" "}
              {crowd ? "everyone agrees" : "you both agree"}.
            </p>
          ) : (
            <>
              <button
                disabled={pending}
                onClick={() =>
                  void action("mood-vote", {
                    round: state.round,
                    proposalId: x.moodProposal!.id,
                    yes: true,
                  })
                }
              >
                Yes
              </button>
              <button
                disabled={pending}
                onClick={() =>
                  void action("mood-vote", {
                    round: state.round,
                    proposalId: x.moodProposal!.id,
                    yes: false,
                  })
                }
              >
                Not tonight
              </button>
            </>
          )}
        </aside>
      )}
      {reveal && state.game !== "lastcall" && !passed && !watching && (
        <div className="reveal-reactions" aria-label="React to this reveal">
          {[
            "No way",
            "Ha",
            "Respect",
            ...(same ? ["Same"] : []),
            ...(canAsk ? ["Tell me more"] : []),
          ].map((kind) => (
            <button
              key={kind}
              disabled={pending}
              onClick={() =>
                void action("reaction", { round: state.round, kind })
              }
            >
              {kind}
            </button>
          ))}
        </div>
      )}
      {reveal &&
        state.game === "rather" &&
        !passed &&
        different &&
        !state.choices.some((c) => c.answer.type === "pass") && (
          <div className="card-follow-up">
            {x.followUp ? (
              <p>What would make the other choice tempting?</p>
            ) : (
              <button
                onClick={() => void action("follow-up", { round: state.round })}
              >
                Flip the card over · a follow-up
              </button>
            )}
          </div>
        )}
      {x.storyRequest && (
        <aside className="story-request">
          <h2>
            {x.storyRequest.from
              ? `${who(x.storyRequest.from)} wants the story.`
              : "Your person wants the story."}
          </h2>
          <p>Share it your way, or leave it here. No explanation needed.</p>
          {(["voice", "text", "pass"] as const).map((choice) => (
            <button
              key={choice}
              disabled={pending}
              onClick={() =>
                void action("story-response", {
                  round: state.round,
                  id: x.storyRequest!.id,
                  choice,
                }).then((ok) => {
                  if (ok && choice !== "pass") onChat(choice);
                })
              }
            >
              {choice === "voice"
                ? "Say it"
                : choice === "text"
                  ? "Type it"
                  : "Not this one"}
            </button>
          ))}
        </aside>
      )}
      {reveal && !watching && (
        <button
          className="account-text-button"
          disabled={pending || x.ready.includes(state.you)}
          onClick={() => void action("ready", { round: state.round })}
        >
          {x.ready.includes(state.you)
            ? crowd
              ? `You’re ready · ${x.ready.length} of ${players.length}`
              : "You’re ready"
            : "Ready for the next card"}
        </button>
      )}
      {state.game !== "lastcall" && (
        <button
          className="account-text-button"
          disabled={pending}
          onClick={() => {
            if (
              window.confirm(
                crowd
                  ? "Go to Last call and close this night? Everyone can pass the closing card."
                  : "Go to Last call and close this night? Both of you can pass the closing card.",
              )
            )
              void action("finish-early", { round: state.round });
          }}
        >
          Finish with Last call
        </button>
      )}
    </section>
  );
}
