import { useState } from "react";
import { prompts } from "../data/prompts";
import { FlameFrame } from "./FlameFrame";
const samples = prompts
  .filter((p) => p.kind === "rather" && p.heat === "chill" && !p.adult)
  .slice(0, 5);
export function SampleReveal({ onStart }: { onStart: () => void }) {
  const [index, setIndex] = useState(0),
    [choice, setChoice] = useState<number | null>(null),
    [revealed, setRevealed] = useState(false);
  const card = samples[index % samples.length];
  return (
    <section
      className="conversation-section sample-conversation"
      aria-labelledby="sample-heading"
    >
      <div className="conversation-copy">
        <span className="eyebrow">Try the moment</span>
        <h2 id="sample-heading">
          One choice.
          <br />A new conversation.
        </h2>
        <p>Pick your answer, lock it in, and see how a shared reveal works.</p>
        <p>
          This is a solo example. No account, live room, or other player is
          involved.
        </p>
        <button className="landing-text-button" onClick={onStart}>
          Invite someone for the real thing →
        </button>
      </div>
      <div className="question-preview question-rather sample-card">
        <FlameFrame game="rather" palette={["#5b8f3c", "#c6e58c"]} />
        <span className="eyebrow">Would You Rather · Chill</span>
        <h3>Would you rather…</h3>
        {!revealed ? (
          <>
            <fieldset className="sample-options">
              <legend>Your answer</legend>
              {card.options?.map((option, i) => (
                <label key={option}>
                  <input
                    type="radio"
                    name="sample-choice"
                    value={i}
                    checked={choice === i}
                    disabled={false}
                    onChange={() => setChoice(i)}
                  />
                  <span>{option}</span>
                </label>
              ))}
            </fieldset>
            <button
              className="online-primary"
              disabled={choice === null}
              onClick={() => setRevealed(true)}
            >
              Lock and reveal the example
            </button>
          </>
        ) : (
          <div className="sample-reveal" aria-live="polite">
            <p>
              <strong>Your answer</strong>
              <br />
              {card.options?.[choice ?? 0]}
            </p>
            <p>
              <strong>Example answer · scripted for this demo</strong>
              <br />
              {card.options?.[0]}
            </p>
            <p>
              {choice === 0
                ? "Same answer. What made you choose it?"
                : "Different answers. What would make the other choice tempting?"}
            </p>
            <p>
              With a real person, their answer stays private until you have both
              chosen.
            </p>
          </div>
        )}
        <button
          className="account-text-button"
          onClick={() => {
            setIndex((i) => i + 1);
            setChoice(null);
            setRevealed(false);
          }}
        >
          Try another example
        </button>
      </div>
    </section>
  );
}
