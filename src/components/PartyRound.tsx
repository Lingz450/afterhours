import { useState, type ReactNode } from "react";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { motion } from "motion/react";
import { games } from "../data/prompts";
import { FlameFrame } from "./FlameFrame";
import { CompanionName, ParticipantAvatar } from "./CompanionIdentity";
import { ThemedSelect } from "./ThemedSelect";
import type { OnlineAnswer, OnlineState } from "../lib/use-online-room";
import "../connection-games.css";
import "../party-games.css";

type PartyGame = "takes" | "meld" | "whosaid" | "rank";

const letter = (i: number) => String.fromCharCode(65 + i);

/**
 * The four party games: Hot Takes (how far do you agree), Mind Meld (one word,
 * matching words score), Who Said It? (write a line, then guess the writers)
 * and Rank It (put four things in order). Answers stay private until everyone
 * has answered, for any number of players.
 */
export function PartyRound({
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
  const game = state.game as PartyGame;
  const options = state.prompt?.options ?? [];
  const players = state.players ?? state.members.map((m) => m.id);
  const watching = !players.includes(state.you);
  const crowd = players.length > 2;
  const locked = pending || !connected;
  const reveal = state.phase === "reveal";
  const guessing = state.phase === "guess";
  const host = state.you === state.hostId;
  const nameOf = (id: string) =>
    (state.members.find((m) => m.id === id)?.name ?? "Someone") +
    (state.members.find((m) => m.id === id)?.isCompanion ? " (AI)" : "");
  const person = (id: string) => state.members.find((m) => m.id === id);
  const answered = Boolean(state.yourAnswer);
  const send = (answer: OnlineAnswer) =>
    void action("answer", { round: state.round, answer });

  // What each player picks or types before submitting, and changing it after.
  const [picked, setPicked] = useState<number | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [word, setWord] = useState("");
  const [line, setLine] = useState("");
  const [changing, setChanging] = useState(false);
  const [guess, setGuess] = useState<Record<string, string>>({});
  const picking = !answered || changing;
  const total = players.length;
  const done = state.responded.length;

  const startChange = () => {
    const value = state.yourAnswer?.value;
    if (game === "takes" && typeof value === "number") setPicked(value);
    if (game === "rank" && typeof value === "string")
      setOrder(value.split(",").map(Number));
    if (game === "meld") setWord(state.yourAnswer?.text ?? "");
    if (game === "whosaid") setLine(state.yourAnswer?.text ?? "");
    setChanging(true);
  };
  const submit = () => {
    if (game === "takes" && picked !== null)
      send({ type: "choice", value: picked });
    else if (game === "rank" && order.length === 4)
      send({ type: "choice", value: order.join(",") });
    else if (game === "meld" && word.trim())
      send({ type: "done", text: word.trim() });
    else if (game === "whosaid" && line.trim())
      send({ type: "done", text: line.trim() });
    else return;
    setChanging(false);
  };
  const canSubmit =
    game === "takes"
      ? picked !== null
      : game === "rank"
        ? order.length === 4
        : game === "meld"
          ? Boolean(word.trim())
          : Boolean(line.trim());

  const result = headline(state, game, nameOf);
  const revealShell = (children: ReactNode) => (
    <section className="connection-result party-result" aria-live="polite">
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
      <span className="connection-result-eyebrow">The reveal</span>
      <h2>{result}</h2>
      {children}
      {!state.outcome?.passed && state.prompt?.followUp && (
        <div className="connection-conversation">
          <span>Talk it through</span>
          <h3>{state.prompt.followUp}</h3>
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
        <p className="online-field-note">The host will start the next round.</p>
      )}
    </section>
  );

  const who = (id: string, size = 32) => {
    const p = person(id);
    return <ParticipantAvatar person={p} size={size} />;
  };

  const intro =
    game === "takes"
      ? "How far do you agree? Pick one."
      : game === "meld"
        ? "One word. Try to match someone."
        : game === "whosaid"
          ? guessing
            ? "Who wrote which line?"
            : "Write a line. Nobody sees whose it is."
          : "Rank all four, first place to last.";

  return (
    <div className={`connection-round connection-${game} party-round`}>
      <motion.div
        className={`online-prompt online-prompt-${game}`}
        initial={{ opacity: 0.85, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <FlameFrame game={game} />
        <span>{games.find((g) => g.id === game)?.name}</span>
        <h1>{state.prompt?.text}</h1>
        <p>{intro}</p>
      </motion.div>

      {watching && !reveal && (
        <p className="connection-watching" role="status">
          You joined during this round, so you’ll watch this one and play from
          the next card.
        </p>
      )}

      {/* ---- Answering ---- */}
      {!reveal && !watching && !guessing && picking && (
        <div className="party-answer">
          {game === "takes" && (
            <div
              className="party-scale"
              role="group"
              aria-label="How far do you agree?"
            >
              {options.map((option, i) => (
                <button
                  key={option}
                  type="button"
                  className="party-scale-step"
                  disabled={locked}
                  aria-pressed={picked === i}
                  onClick={() => setPicked(i)}
                >
                  <span aria-hidden="true">{i < 2 ? "＋" : "−"}</span>
                  {option}
                  {picked === i && <Check size={16} />}
                </button>
              ))}
            </div>
          )}
          {game === "meld" && (
            <label className="party-field">
              <span>Your word</span>
              <input
                value={word}
                maxLength={24}
                disabled={locked}
                autoComplete="off"
                placeholder="One word"
                onChange={(e) => setWord(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canSubmit) submit();
                }}
              />
              <small>{word.trim().length}/24</small>
            </label>
          )}
          {game === "whosaid" && (
            <label className="party-field">
              <span>Your line</span>
              <textarea
                value={line}
                maxLength={140}
                rows={3}
                disabled={locked}
                placeholder="Write it your way"
                onChange={(e) => setLine(e.target.value)}
              />
              <small>{line.trim().length}/140</small>
            </label>
          )}
          {game === "rank" && (
            <>
              <p className="party-help">
                Tap in order: first choice first. Tap a ranked item to take it
                back.
              </p>
              <div
                className="party-rank"
                role="group"
                aria-label="Rank the four"
              >
                {options.map((option, i) => {
                  const place = order.indexOf(i);
                  return (
                    <button
                      key={option}
                      type="button"
                      className="party-rank-item"
                      disabled={locked}
                      aria-pressed={place >= 0}
                      aria-label={
                        place >= 0
                          ? `${option}, place ${place + 1}. Tap to remove.`
                          : option
                      }
                      onClick={() =>
                        setOrder((old) =>
                          place >= 0 ? old.filter((x) => x !== i) : [...old, i],
                        )
                      }
                    >
                      <span className="party-rank-place" aria-hidden="true">
                        {place >= 0 ? place + 1 : letter(i)}
                      </span>
                      <span>{option}</span>
                    </button>
                  );
                })}
              </div>
              {order.length > 0 && (
                <button
                  type="button"
                  className="account-text-button"
                  disabled={locked}
                  onClick={() => setOrder([])}
                >
                  Start again
                </button>
              )}
            </>
          )}
          <div className="connection-submit">
            <button
              className="online-primary"
              disabled={locked || !canSubmit}
              onClick={submit}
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
          <p className="party-note">
            Answers stay private until{" "}
            {crowd ? "everyone submits" : "both of you submit"}.
          </p>
        </div>
      )}

      {!reveal && !watching && !guessing && !picking && (
        <div className="party-answer">
          <p role="status" className="party-status">
            <LockKeyhole size={15} />
            {crowd
              ? `Your answer is in. ${done} of ${total} have submitted. You can change it until everyone has.`
              : "Your answer is in. You can change it until the other player submits."}
          </p>
          {state.yourAnswer?.type !== "pass" && (
            <button
              className="account-text-button"
              disabled={locked}
              onClick={startChange}
            >
              Change my answer
            </button>
          )}
        </div>
      )}

      {/* ---- Who Said It?: guessing the writers ---- */}
      {guessing && (
        <GuessStep
          state={state}
          players={players}
          watching={watching}
          locked={locked}
          guess={guess}
          setGuess={setGuess}
          nameOf={nameOf}
          onGuess={(answer) =>
            void action("reflect", { round: state.round, answer })
          }
        />
      )}

      {/* ---- The reveal ---- */}
      {reveal &&
        game === "takes" &&
        revealShell(
          <TakesReveal
            state={state}
            options={options}
            nameOf={nameOf}
            who={who}
          />,
        )}
      {reveal &&
        game === "meld" &&
        revealShell(<MeldReveal state={state} nameOf={nameOf} who={who} />)}
      {reveal &&
        game === "rank" &&
        revealShell(
          <RankReveal
            state={state}
            options={options}
            nameOf={nameOf}
            who={who}
          />,
        )}
      {reveal &&
        game === "whosaid" &&
        revealShell(<WhoSaidReveal state={state} nameOf={nameOf} who={who} />)}
    </div>
  );
}

/** The line above the reveal: what happened at the table this round. */
function headline(
  state: OnlineState,
  game: PartyGame,
  nameOf: (id: string) => string,
) {
  const o = state.outcome;
  if (!o) return "";
  if (o.passed) return "This round was passed.";
  if (game === "takes") {
    const label = (v: number) => state.prompt?.options?.[v] ?? "";
    if (o.unanimous) {
      const step = o.steps?.find((s) => s.ids.length);
      return `Everyone picked “${label(step?.value ?? 0)}”.`;
    }
    if (o.split)
      return `A split room: ${o.agree} agree, ${o.disagree} disagree.`;
    return (o.agree ?? 0) > 0
      ? "Everyone leans agree."
      : "Everyone leans disagree.";
  }
  if (game === "meld") {
    if (o.everyone) return "A perfect meld. Everyone matched.";
    if (o.matched)
      return `Melded: ${o.melds?.map((m) => `“${m.word}”`).join(", ")}.`;
    return "No meld this time. So close, surely.";
  }
  if (game === "rank") {
    const top = o.consensus?.[0];
    return top === undefined
      ? ""
      : `The room’s first pick: ${state.prompt?.options?.[top]}.`;
  }
  const best = [...(o.scores ?? [])].sort((a, b) => b.right - a.right)[0];
  return best && best.of > 0
    ? `${nameOf(best.id)} knew the room best: ${best.right} of ${best.of}.`
    : "The writers are revealed.";
}

type RevealProps = {
  state: OnlineState;
  nameOf: (id: string) => string;
  who: (id: string, size?: number) => ReactNode;
};

function TakesReveal({
  state,
  options,
  who,
}: RevealProps & { options: string[] }) {
  const steps = state.outcome?.steps ?? [];
  const most = Math.max(1, ...steps.map((s) => s.ids.length));
  return (
    <ul className="party-takes" aria-label="Who picked what">
      {steps.map((step) => (
        <li key={step.value} className={step.ids.length ? "has-people" : ""}>
          <div className="party-takes-head">
            <strong>{options[step.value]}</strong>
            <span>{step.ids.length}</span>
          </div>
          <div className="party-takes-bar" aria-hidden="true">
            <i style={{ width: `${(step.ids.length / most) * 100}%` }} />
          </div>
          {step.ids.length > 0 && (
            <div className="party-people">
              {step.ids.map((id) => (
                <span key={id}>
                  {who(id, 24)}
                  {
                    <CompanionName
                      person={state.members.find((m) => m.id === id)}
                    />
                  }
                </span>
              ))}
            </div>
          )}
        </li>
      ))}
      {state.choices.some((c) => c.answer.type === "pass") && (
        <li className="is-passed">
          <div className="party-takes-head">
            <strong>Passed</strong>
          </div>
          <div className="party-people">
            {state.choices
              .filter((c) => c.answer.type === "pass")
              .map((c) => (
                <span key={c.id}>
                  {
                    <CompanionName
                      person={state.members.find((m) => m.id === c.id)}
                    />
                  }
                </span>
              ))}
          </div>
        </li>
      )}
    </ul>
  );
}

function MeldReveal({ state, who }: RevealProps) {
  const melders = new Set(state.outcome?.melds?.flatMap((m) => m.ids) ?? []);
  return (
    <ul className="party-words" aria-label="Everyone’s word">
      {state.choices.map((c) => (
        <li key={c.id} className={melders.has(c.id) ? "is-meld" : ""}>
          {who(c.id, 34)}
          <div>
            <strong>
              {
                <CompanionName
                  person={state.members.find((m) => m.id === c.id)}
                />
              }
            </strong>
            <p>{c.answer.type === "pass" ? "Passed" : (c.answer.text ?? "")}</p>
          </div>
          {melders.has(c.id) && <span className="party-badge">Meld</span>}
        </li>
      ))}
    </ul>
  );
}

function RankReveal({
  state,
  options,
  nameOf,
  who,
}: RevealProps & { options: string[] }) {
  const o = state.outcome;
  const consensus = o?.consensus ?? [];
  return (
    <>
      <ol className="party-consensus" aria-label="The room’s order">
        {consensus.map((item, place) => (
          <li key={item}>
            <span className="party-rank-place">{place + 1}</span>
            <span>{options[item]}</span>
            <small>{o?.totals?.[item]} pts</small>
          </li>
        ))}
      </ol>
      <p className="party-alike">
        {o?.closest?.[0] && (
          <>
            Closest to the room: <strong>{nameOf(o.closest[0].id)}</strong> (
            {o.closest[0].match}% alike).{" "}
          </>
        )}
        {o?.twins && (
          <>
            Most alike:{" "}
            <strong>
              {nameOf(o.twins.a)} and {nameOf(o.twins.b)}
            </strong>{" "}
            ({o.twins.match}%).
          </>
        )}
      </p>
      <ul className="party-orders" aria-label="Each player’s order">
        {state.choices.map((c) => (
          <li key={c.id}>
            {who(c.id, 28)}
            <div>
              <strong>
                {
                  <CompanionName
                    person={state.members.find((m) => m.id === c.id)}
                  />
                }
              </strong>
              <p>
                {c.answer.type === "pass"
                  ? "Passed"
                  : String(c.answer.value)
                      .split(",")
                      .map((i, place) => `${place + 1}. ${options[Number(i)]}`)
                      .join("  ·  ")}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function WhoSaidReveal({ state, nameOf, who }: RevealProps) {
  const o = state.outcome;
  const guessesOf = (index: number, authorId: string) =>
    (state.reflections ?? [])
      .filter((r) => r.id !== authorId && r.answer.type === "guess")
      .map((r) => ({ id: r.id, said: r.answer.map?.[String(index)] }));
  return (
    <>
      <ol className="party-lines" aria-label="The lines and their writers">
        {(o?.reveal ?? []).map((line) => {
          const spotted = guessesOf(line.index, line.authorId).filter(
            (g) => g.said === line.authorId,
          );
          return (
            <li key={line.index}>
              <p className="party-line-text">“{line.text}”</p>
              <div className="party-line-writer">
                {who(line.authorId, 28)}
                <strong>
                  {
                    <CompanionName
                      person={state.members.find((m) => m.id === line.authorId)}
                    />
                  }
                </strong>
                <small>
                  {spotted.length === 0
                    ? "Nobody spotted this one"
                    : `Spotted by ${spotted.map((g) => nameOf(g.id)).join(", ")}`}
                </small>
              </div>
            </li>
          );
        })}
      </ol>
      {(o?.scores?.length ?? 0) > 0 && (
        <ul className="party-scores" aria-label="Guesses right">
          {[...(o?.scores ?? [])]
            .sort((a, b) => b.right - a.right)
            .map((s) => (
              <li key={s.id}>
                {who(s.id, 24)}
                <strong>
                  {
                    <CompanionName
                      person={state.members.find((m) => m.id === s.id)}
                    />
                  }
                </strong>
                <span>
                  {s.right} of {s.of}
                </span>
              </li>
            ))}
        </ul>
      )}
    </>
  );
}

/** Who Said It?: match each shuffled line to the person who wrote it. */
function GuessStep({
  state,
  players,
  watching,
  locked,
  guess,
  setGuess,
  nameOf,
  onGuess,
}: {
  state: OnlineState;
  players: string[];
  watching: boolean;
  locked: boolean;
  guess: Record<string, string>;
  setGuess: (next: Record<string, string>) => void;
  nameOf: (id: string) => string;
  onGuess: (answer: unknown) => void;
}) {
  const lines = state.lines ?? [];
  const mine = state.yourLine;
  const wrote = lines.length > 0 && mine !== null && mine !== undefined;
  const others = lines.filter((l) => l.index !== mine);
  // People you can pick: everyone who wrote a line, except you.
  const candidates = players.filter((id) => id !== state.you);
  const picked = others.map((l) => guess[String(l.index)]).filter(Boolean);
  const complete =
    others.length > 0 &&
    picked.length === others.length &&
    new Set(picked).size === picked.length;
  if (watching)
    return (
      <p className="connection-watching" role="status">
        You joined during this round, so you’ll watch this one.
      </p>
    );
  if (!wrote)
    return (
      <p className="party-status" role="status">
        You passed on writing a line, so there’s nothing to guess. Waiting for
        the others.
      </p>
    );
  if (state.yourReflection)
    return (
      <p className="party-status" role="status">
        <LockKeyhole size={15} />
        Your guesses are in. Waiting for the others.
      </p>
    );
  return (
    <div className="party-answer">
      <ol className="party-guess" aria-label="Match each line to its writer">
        {lines.map((l) => (
          <li key={l.index} className={l.index === mine ? "is-yours" : ""}>
            <p className="party-line-text">“{l.text}”</p>
            {l.index === mine ? (
              <span className="party-badge">Your line</span>
            ) : (
              <ThemedSelect
                label={`Who wrote line ${l.index + 1}?`}
                value={guess[String(l.index)] ?? ""}
                placeholder="Who wrote it?"
                disabled={locked}
                onChange={(id) => setGuess({ ...guess, [String(l.index)]: id })}
                options={candidates.map((id) => ({
                  value: id,
                  label: nameOf(id).replace(" (AI)", ""),
                  isCompanion: state.members.find((m) => m.id === id)
                    ?.isCompanion,
                }))}
              />
            )}
          </li>
        ))}
      </ol>
      {picked.length === others.length && !complete && (
        <p className="party-note" role="alert">
          Give every line a different writer.
        </p>
      )}
      <div className="connection-submit">
        <button
          className="online-primary"
          disabled={locked || !complete}
          onClick={() => onGuess({ type: "guess", map: guess })}
        >
          Lock my guesses <Check size={16} />
        </button>
        <button
          className="account-text-button"
          disabled={locked}
          onClick={() => onGuess({ type: "pass" })}
        >
          Pass the guessing
        </button>
      </div>
    </div>
  );
}
