import { useState } from "react";
import { ArrowRight, Check, EqualNot, LockKeyhole } from "lucide-react";
import { motion } from "motion/react";
import { games } from "../data/prompts";
import { fillStem, parseBothSides } from "../lib/both-sides";
import { FlameFrame } from "./FlameFrame";
import { ProfileAvatar } from "./ProfileSettings";
import { CompanionName } from "./CompanionIdentity";
import type { OnlineState } from "../lib/use-online-room";
import "../connection-games.css";

const letter = (i: number) => String.fromCharCode(65 + i);

/**
 * Both Sides: each player answers one card twice (about themselves, then about
 * their partner). The reveal puts the two views next to each other.
 */
export function BothSidesRound({
  state,
  action,
  pending,
  connected,
}: {
  state: OnlineState;
  action: (name: string, input?: unknown) => Promise<unknown>;
  pending: boolean;
  connected: boolean;
}) {
  const [step, setStep] = useState<0 | 1>(0);
  const [self, setSelf] = useState<number | null>(null);
  const [other, setOther] = useState<number | null>(null);
  // After submitting, players can still change their answers until their
  // partner has submitted.
  const [changing, setChanging] = useState(false);
  // Someone who joined during this round watches it, and plays from the next.
  const players = state.players ?? state.members.map((m) => m.id);
  const watching = !players.includes(state.you);
  const partner = state.members.find(
    (m) => players.includes(m.id) && m.id !== state.you,
  );
  const partnerName =
    (partner?.name ?? "your partner") + (partner?.isCompanion ? " (AI)" : "");
  const host = state.you === state.hostId;
  const locked = pending || !connected;
  const reveal = state.phase === "reveal";
  const stem = state.prompt?.text ?? "";
  const options = state.prompt?.options ?? [];
  const mine = parseBothSides(state.yourAnswer?.value);
  const views = state.outcome?.views ?? [];
  const matches = state.outcome?.matches ?? 0;
  const result = state.outcome?.passed
    ? "This round was passed."
    : matches === 2
      ? "You see each other clearly."
      : matches === 1
        ? "One view matches."
        : "Different views, both ways.";
  const subjectName = (id: string) =>
    id === state.you
      ? "you"
      : (state.members.find((m) => m.id === id)?.name ?? "them");
  const lock = () => {
    if (self === null || other === null) return;
    void action("answer", {
      round: state.round,
      answer: { type: "choice", value: `${self}:${other}` },
    });
    setChanging(false);
  };
  const choose = (i: number) => {
    if (step === 0) {
      setSelf(i);
      setStep(1);
    } else setOther(i);
  };
  const picked = step === 0 ? self : other;
  const heading = reveal
    ? "Here is how you each see it."
    : fillStem(stem, step === 0 ? "you" : partnerName);

  return (
    <div className="connection-round connection-bothsides">
      <motion.div
        className="online-prompt online-prompt-bothsides"
        initial={{ opacity: 0.85, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <FlameFrame game="bothsides" />
        <span>{games.find((g) => g.id === "bothsides")?.name}</span>
        <h1>{heading}</h1>
        <p>
          {reveal
            ? "Same card. Two views each."
            : mine
              ? "Your answers are in."
              : step === 0
                ? "First, answer for yourself."
                : `Now answer for ${partnerName}.`}
        </p>
      </motion.div>

      {!reveal && watching && (
        <p className="connection-watching" role="status">
          You joined during this round, so you’ll watch this one and play from
          the next card. Both Sides is for two, so it sits out once three or
          more are playing.
        </p>
      )}
      {!reveal && !watching && (!state.yourAnswer || changing) && (
        <div className="bs-answer">
          <ol className="bs-steps" aria-label="Your two answers">
            <li aria-current={step === 0 ? "step" : undefined}>
              <span>1</span> About you
              {self !== null && step === 1 && <Check size={14} />}
            </li>
            <li aria-current={step === 1 ? "step" : undefined}>
              <span>2</span> About {partnerName}
            </li>
          </ol>
          <div
            className="connection-options"
            role="group"
            aria-label={
              step === 0 ? "Choose for yourself" : `Choose for ${partnerName}`
            }
          >
            {options.map((option, i) => (
              <button
                className="connection-option"
                key={`${step}-${i}`}
                disabled={locked}
                aria-pressed={picked === i}
                onClick={() => choose(i)}
              >
                <span className="connection-option-number">{letter(i)}</span>
                <span>{option}</span>
                {picked === i && <Check size={18} />}
              </button>
            ))}
          </div>
          <div className="bs-actions">
            {step === 1 && (
              <>
                <button
                  className="online-primary"
                  disabled={locked || other === null}
                  onClick={lock}
                >
                  Submit answers <Check size={16} />
                </button>
                <button
                  className="account-text-button"
                  disabled={locked}
                  onClick={() => setStep(0)}
                >
                  Back to my first answer
                </button>
              </>
            )}
            {changing ? (
              <button
                className="account-text-button"
                disabled={locked}
                onClick={() => setChanging(false)}
              >
                Keep my submitted answers
              </button>
            ) : (
              <button
                className="account-text-button"
                disabled={locked}
                onClick={() =>
                  void action("answer", {
                    round: state.round,
                    answer: { type: "pass" },
                  })
                }
              >
                Pass this card
              </button>
            )}
            <p>Answers stay private until you have both submitted.</p>
          </div>
        </div>
      )}

      {!reveal && state.yourAnswer && !changing && (
        <div className="bs-answer">
          {mine && (
            <ul className="bs-recap" aria-label="Your locked answers">
              <li>
                <span>About you</span>
                <p>
                  <b>{letter(mine.self)}</b> {options[mine.self]}
                </p>
              </li>
              <li>
                <span>About {partnerName}</span>
                <p>
                  <b>{letter(mine.other)}</b> {options[mine.other]}
                </p>
              </li>
            </ul>
          )}
          <div className="connection-choice-status">
            <p role="status">
              <LockKeyhole size={15} />
              {mine
                ? `Your answers are in. You can change them until ${partnerName} submits.`
                : `You passed this card. Waiting for ${partnerName}.`}
            </p>
            {mine && (
              <button
                className="account-text-button"
                disabled={locked}
                onClick={() => {
                  setSelf(mine.self);
                  setOther(mine.other);
                  setStep(0);
                  setChanging(true);
                }}
              >
                Change my answers
              </button>
            )}
          </div>
        </div>
      )}

      {reveal && (
        <section className="connection-result" aria-live="polite">
          <span className="connection-result-eyebrow">The reveal</span>
          <h2>{result}</h2>
          {!state.outcome?.passed && (
            <>
              <p className="bs-score">{matches} of 2 views match</p>
              <div className="bs-panels">
                {/* You are always first, and you are always on the left. */}
                {[...views]
                  .sort(
                    (a, b) =>
                      Number(b.id === state.you) - Number(a.id === state.you),
                  )
                  .map((view) => {
                    const subject = state.members.find((m) => m.id === view.id);
                    const subjectIsMe = view.id === state.you;
                    const speakers = [
                      state.members.find((m) => m.id === state.you),
                      partner,
                    ];
                    return (
                      <article
                        className={`bs-panel ${view.same ? "is-same" : ""}`}
                        key={view.id}
                      >
                        <header>
                          <span>
                            About{" "}
                            <CompanionName person={subject} you={subjectIsMe} />
                          </span>
                          <h3>{fillStem(stem, subjectName(view.id))}</h3>
                        </header>
                        <div className="bs-cells">
                          {speakers.map((speaker) => {
                            if (!speaker) return null;
                            const speakerIsMe = speaker.id === state.you;
                            const aboutThemselves = speaker.id === view.id;
                            const pick = aboutThemselves
                              ? view.self
                              : view.seen;
                            const caption = aboutThemselves
                              ? speakerIsMe
                                ? "You said about yourself"
                                : `${speaker.name} said about themselves`
                              : speakerIsMe
                                ? `You see ${subject?.name} as`
                                : `${speaker.name} sees you as`;
                            return (
                              <div className="bs-cell" key={speaker.id}>
                                <div className="bs-speaker">
                                  <ProfileAvatar
                                    profile={{
                                      avatar: speaker.avatar ?? 0,
                                      color: speaker.color ?? 0,
                                      photo: speaker.photo ?? null,
                                    }}
                                    size={26}
                                  />
                                  <strong>
                                    <CompanionName
                                      person={speaker}
                                      you={speakerIsMe}
                                    />
                                  </strong>
                                </div>
                                <span className="bs-caption">{caption}</span>
                                <p className="bs-pick">
                                  <b>{letter(pick)}</b>
                                  {options[pick]}
                                </p>
                              </div>
                            );
                          })}
                          <span className="bs-link" aria-hidden="true">
                            {view.same ? (
                              <Check size={16} />
                            ) : (
                              <EqualNot size={16} />
                            )}
                          </span>
                        </div>
                        <footer>
                          {view.same ? (
                            <>
                              <Check size={15} /> Same view
                            </>
                          ) : (
                            <>
                              <EqualNot size={15} /> Different views
                            </>
                          )}
                        </footer>
                      </article>
                    );
                  })}
              </div>
            </>
          )}
          {!state.outcome?.passed && state.prompt?.followUp && (
            <div className="connection-conversation">
              <span>Talk about it</span>
              <h3>{state.prompt.followUp}</h3>
              <p>
                A match is a conversation starter. A difference is a better one.
              </p>
            </div>
          )}
          {host ? (
            <button
              className="online-primary"
              disabled={locked}
              onClick={() => void action("next", { round: state.round })}
            >
              {state.round === state.rounds ? "Finish the night" : "Next round"}
              <ArrowRight size={17} />
            </button>
          ) : (
            <p className="online-field-note">
              The host will start the next round.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
