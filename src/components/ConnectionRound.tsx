import { useState } from "react";
import { ArrowRight, Check, Heart, LockKeyhole } from "lucide-react";
import { motion } from "motion/react";
import { games } from "../data/prompts";
import { FlameFrame } from "./FlameFrame";
import { ProfileAvatar } from "./ProfileSettings";
import type { OnlineAnswer, OnlineState } from "../lib/use-online-room";
import "../connection-games.css";

export function ConnectionRound({
  state,
  action,
  pending,
  connected,
  onChat,
}: {
  state: OnlineState;
  action: (name: string, input?: unknown) => Promise<unknown>;
  pending: boolean;
  connected: boolean;
  onChat?: (mode: "text" | "voice") => void;
}) {
  const [statements, setStatements] = useState(["", "", ""]);
  const [lie, setLie] = useState<number | null>(null);
  const [reflection, setReflection] = useState("");
  // Players pick, can change their mind, then submit. They can still change a
  // submitted answer until their partner has submitted theirs.
  const [picked, setPicked] = useState<number | null>(null);
  const [changing, setChanging] = useState(false);
  const actor = state.members.find((m) => m.id === state.turnId);
  const mine = state.you === state.turnId;
  const host = state.you === state.hostId;
  const locked = pending || !connected;
  const reveal = state.phase === "reveal";
  const reflecting = state.phase === "reflect";
  const shown = reflecting || reveal;
  const send = (answer: OnlineAnswer) =>
    void action("answer", { round: state.round, answer });
  const partner = state.members.find((m) => m.id !== state.you);
  const answered = Boolean(state.yourAnswer);
  const picking = !answered || changing;
  const chosen = picking
    ? picked
    : typeof state.yourAnswer?.value === "number"
      ? state.yourAnswer.value
      : null;
  const respond = (answer: OnlineAnswer) =>
    void action("reflect", { round: state.round, answer });
  const label = (answer: OnlineAnswer) =>
    answer.type === "pass"
      ? "Passed"
      : answer.type === "done"
        ? answer.text || "Shared in conversation"
        : (state.prompt?.options?.[Number(answer.value)] ?? "Choice made");
  const result = state.outcome?.passed
    ? "This round was passed."
    : state.game === "lies"
      ? state.outcome?.guessedRight
        ? "Lie spotted."
        : "The bluff worked."
      : state.game === "knowme"
        ? state.outcome?.guessedRight
          ? "A good read."
          : "Something new to know."
        : state.outcome?.matched
          ? "On the same wavelength."
          : "Two different perspectives.";
  return (
    <div className={`connection-round connection-${state.game}`}>
      <motion.div
        className={`online-prompt online-prompt-${state.game}`}
        initial={{ opacity: 0.85, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <FlameFrame
          game={
            state.game === "lies"
              ? "lies"
              : state.game === "knowme"
                ? "knowme"
                : "together"
          }
        />
        <span>{games.find((g) => g.id === state.game)?.name}</span>
        <h1>{state.prompt?.text}</h1>
        {state.prompt?.drop &&
          (state.serverTime ?? Infinity) < state.prompt.drop.expiresAt && (
            <span className="fresh-card-label">
              New · {state.prompt.drop.title}
            </span>
          )}
        <p>
          {state.game === "lies"
            ? `${actor?.name ?? "Your player"}’s stories`
            : state.game === "knowme"
              ? `This round is about ${mine ? "you" : (actor?.name ?? "your player")}.`
              : "Choose for yourself. There is no right answer."}
        </p>
      </motion.div>
      {state.phase === "compose" ? (
        mine ? (
          <form
            className="connection-compose"
            onSubmit={(event) => {
              event.preventDefault();
              void action("compose", { round: state.round, statements, lie });
            }}
          >
            <div className="connection-instructions">
              <h2>Make one of them up.</h2>
              <p>
                Two statements must be true about you. Mark the lie; we’ll
                shuffle them before your friend guesses.
              </p>
              <p className="connection-hint">
                Need a starting point? Think about {state.prompt?.theme}.
                {state.prompt?.deep
                  ? " Try something they might not already know."
                  : ""}
              </p>
            </div>
            {statements.map((statement, i) => (
              <div className="connection-statement" key={i}>
                <label htmlFor={`statement-${i}`}>Statement {i + 1}</label>
                <textarea
                  id={`statement-${i}`}
                  maxLength={240}
                  rows={2}
                  value={statement}
                  disabled={locked}
                  onChange={(e) =>
                    setStatements((old) =>
                      old.map((s, j) => (j === i ? e.target.value : s)),
                    )
                  }
                  required
                />
                <label className="connection-radio">
                  <input
                    type="radio"
                    name="which-lie"
                    value={i}
                    checked={lie === i}
                    disabled={locked}
                    onChange={() => setLie(i)}
                    required
                  />
                  This is my lie
                </label>
              </div>
            ))}
            <button
              className="online-primary"
              disabled={
                locked || lie === null || statements.some((s) => !s.trim())
              }
              type="submit"
            >
              Lock my statements <LockKeyhole size={16} />
            </button>
            <button
              className="account-text-button"
              type="button"
              disabled={locked}
              onClick={() =>
                void action("compose", { round: state.round, pass: true })
              }
            >
              Pass this round
            </button>
          </form>
        ) : (
          <div className="connection-wait" role="status">
            <h2>{actor?.name} is writing their three statements.</h2>
            <p>You’ll get to guess which one is the lie.</p>
          </div>
        )
      ) : (
        <>
          {state.prompt?.options && (
            <div
              className="connection-options"
              role={shown ? "list" : "group"}
              aria-label={
                state.game === "lies" ? "The three statements" : "Your choices"
              }
            >
              {!shown && (
                <p className="connection-instructions">
                  {state.game === "lies"
                    ? mine
                      ? "Your statements are shuffled. Wait for their guess."
                      : "Which one is the lie?"
                    : state.game === "knowme"
                      ? mine
                        ? "Pick your own answer."
                        : "Guess the answer they would choose."
                      : "Which choice feels most like you?"}
                </p>
              )}
              {state.prompt.options.map((option, i) =>
                shown || (state.game === "lies" && mine) ? (
                  <div
                    className={`connection-option ${shown && state.game === "lies" && state.outcome?.correctIndex === i ? "is-correct" : ""}`}
                    key={i}
                    role={shown ? "listitem" : undefined}
                  >
                    <span className="connection-option-number">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{option}</span>
                    {shown &&
                      state.game === "lies" &&
                      state.outcome?.correctIndex === i && (
                        <strong>The lie</strong>
                      )}
                  </div>
                ) : (
                  <button
                    className="connection-option"
                    key={i}
                    disabled={locked || !picking}
                    aria-pressed={chosen === i}
                    onClick={() => setPicked(i)}
                  >
                    <span className="connection-option-number">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span>{option}</span>
                    {chosen === i && <Check size={18} />}
                  </button>
                ),
              )}
            </div>
          )}
          {!shown && (
            <div className="connection-choice-status">
              {state.game === "lies" && mine ? (
                <p role="status">Your friend is making their guess.</p>
              ) : picking ? (
                <div className="connection-submit">
                  <button
                    className="online-primary"
                    disabled={locked || picked === null}
                    onClick={() => {
                      if (picked === null) return;
                      send({ type: "choice", value: picked });
                      setChanging(false);
                    }}
                  >
                    Submit answer <Check size={16} />
                  </button>
                  {changing ? (
                    <button
                      className="account-text-button"
                      disabled={locked}
                      onClick={() => setChanging(false)}
                    >
                      Keep my first answer
                    </button>
                  ) : (
                    <button
                      className="account-text-button"
                      disabled={locked}
                      onClick={() => send({ type: "pass" })}
                    >
                      Pass this card
                    </button>
                  )}
                </div>
              ) : (
                <div className="connection-submit">
                  <p role="status">
                    <LockKeyhole size={15} />
                    Your answer is in. You can change it until{" "}
                    {partner?.name ?? "your player"} submits.
                  </p>
                  {state.yourAnswer?.type === "choice" && (
                    <button
                      className="account-text-button"
                      disabled={locked}
                      onClick={() => {
                        setPicked(
                          typeof state.yourAnswer?.value === "number"
                            ? state.yourAnswer.value
                            : null,
                        );
                        setChanging(true);
                      }}
                    >
                      Change my answer
                    </button>
                  )}
                </div>
              )}
              {state.game !== "lies" && (
                <p>Answers stay private until both of you submit.</p>
              )}
            </div>
          )}
          {shown && (
            <section className="connection-result" aria-live="polite">
              {onChat && (
                <div className="card-reply-actions">
                  <button type="button" onClick={() => onChat("voice")}>
                    Talk about this card
                  </button>
                  <button type="button" onClick={() => onChat("text")}>
                    Write a reply
                  </button>
                </div>
              )}
              <span className="connection-result-eyebrow">
                {state.game === "together" ? (
                  <>
                    <Heart size={15} />A little more understanding
                  </>
                ) : (
                  "The reveal"
                )}
              </span>
              <h2>{result}</h2>
              {state.choices.length > 0 && (
                <ul className="connection-choices">
                  {state.choices.map((choice) => {
                    const player = state.members.find(
                      (m) => m.id === choice.id,
                    );
                    return (
                      <li key={choice.id}>
                        <ProfileAvatar
                          profile={{
                            avatar: player?.avatar ?? 0,
                            color: player?.color ?? 0,
                            photo: player?.photo ?? null,
                          }}
                          size={34}
                        />
                        <div>
                          <strong>
                            {player?.name}
                            {state.game === "knowme"
                              ? choice.id === state.turnId
                                ? " · their answer"
                                : " · the guess"
                              : ""}
                          </strong>
                          <p>{label(choice.answer)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!state.outcome?.passed && state.prompt?.followUp && (
                <div className="connection-conversation">
                  <span>
                    {state.game === "together"
                      ? "Talk it through"
                      : "There’s a story here"}
                  </span>
                  <h3>{state.prompt.followUp}</h3>
                  {state.game === "together" && (
                    <p>
                      A match is a conversation starter. Different choices are
                      useful too.
                    </p>
                  )}
                </div>
              )}
              {reflecting && (
                <div className="connection-reflection">
                  <p>
                    Write a private reflection, or talk in chat or by voice.
                    Written reflections reveal after both of you share or pass.
                  </p>
                  {state.yourReflection ? (
                    <p role="status">
                      <LockKeyhole size={15} />
                      Your reflection is saved. Waiting for your player.
                    </p>
                  ) : (
                    <>
                      <label htmlFor="connection-reflection">
                        Your reflection (optional)
                      </label>
                      <textarea
                        id="connection-reflection"
                        maxLength={500}
                        rows={3}
                        value={reflection}
                        onChange={(e) => setReflection(e.target.value)}
                        disabled={locked}
                      />
                      <div className="connection-reflection-actions">
                        <button
                          className="online-primary"
                          disabled={locked}
                          onClick={() =>
                            respond({ type: "done", text: reflection })
                          }
                        >
                          {reflection.trim()
                            ? "Share my reflection"
                            : "I’ve shared in conversation"}
                          <Check size={16} />
                        </button>
                        <button
                          className="account-text-button"
                          disabled={locked}
                          onClick={() => respond({ type: "pass" })}
                        >
                          Pass the reflection
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
              {reveal && Boolean(state.reflections?.length) && (
                <ul className="connection-reflections">
                  {state.reflections?.map((item) => (
                    <li key={item.id}>
                      <strong>
                        {state.members.find((m) => m.id === item.id)?.name}
                      </strong>
                      <p>{label(item.answer)}</p>
                    </li>
                  ))}
                </ul>
              )}
              {reveal &&
                (host ? (
                  <button
                    className="online-primary"
                    disabled={locked}
                    onClick={() => void action("next", { round: state.round })}
                  >
                    {state.round === state.rounds
                      ? "Finish the night"
                      : "Next round"}
                    <ArrowRight size={17} />
                  </button>
                ) : (
                  <p className="online-field-note">
                    The host will start the next round.
                  </p>
                ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
