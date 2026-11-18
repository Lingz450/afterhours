import { FlameFrame } from "./FlameFrame";
import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  LoaderCircle,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { games, type Heat, type Mode } from "../data/prompts";
import { onlineRequest } from "../lib/account";
import {
  useOnlineRoom,
  type OnlineAnswer,
  type OnlineState,
} from "../lib/use-online-room";
import { AccountGate, type OnlineAccount } from "./AccountGate";
import { Logo } from "./Lobby";
import { ProfileAvatar, ProfileSettings } from "./ProfileSettings";
import { ChatDock } from "./ChatDock";
import { Switch } from "./ui/switch";
import "../online.css";
import "../auth-design.css";

export default function OnlineExperience({ onHome }: { onHome: () => void }) {
  return (
    <AccountGate onHome={onHome}>
      {(account) => <OnlineHome account={account} onHome={onHome} />}
    </AccountGate>
  );
}
function OnlineHome({
  account,
  onHome,
}: {
  account: OnlineAccount;
  onHome: () => void;
}) {
  const [roomId, setRoomId] = useState(
    () => new URLSearchParams(location.search).get("online") ?? "",
  );
  const [invite, setInvite] = useState(
    () => new URLSearchParams(location.search).get("invite") ?? "",
  );
  const [editing, setEditing] = useState(false);
  const [profileKey, setProfileKey] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [roomId]);
  const enter = (room: OnlineState, token: string) => {
    setRoomId(room.id);
    setInvite(token);
    history.replaceState(
      null,
      "",
      `/?online=${room.id}&invite=${encodeURIComponent(token)}`,
    );
  };
  const leave = () => {
    if (roomId)
      void onlineRequest("/api/online/room", { roomId, action: "leave" }).catch(
        () => {},
      );
    history.replaceState(null, "", location.pathname);
    setRoomId("");
    setInvite("");
  };
  const home = () => {
    leave();
    onHome();
  };
  return (
    <div className="online-shell">
      <header className="online-header">
        <Logo onClick={home} />
        <div className="online-header-actions">
          <button
            className="online-profile"
            aria-label="Your online profile"
            onClick={() => {
              setProfileKey((k) => k + 1);
              setEditing(true);
            }}
          >
            <ProfileAvatar profile={account.profile} size={32} />
            <span>{account.profile.name}</span>
          </button>
          <button
            className="online-icon"
            aria-label="Sign out"
            title="Sign out"
            onClick={() => {
              void (async () => {
                if (roomId)
                  await onlineRequest("/api/online/room", {
                    roomId,
                    action: "leave",
                  }).catch(() => {});
                await account.signOut();
                history.replaceState(null, "", location.pathname);
              })().catch((e) => setError(e.message));
            }}
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>
      {error && (
        <p className="online-error online-global-error" role="alert">
          {error}
        </p>
      )}
      {roomId ? (
        <OnlineTable
          key={roomId}
          account={account}
          roomId={roomId}
          invite={invite}
          onLeave={leave}
        />
      ) : (
        <OnlineSetup onCreated={enter} onHome={onHome} />
      )}
      <ProfileSettings
        key={profileKey}
        open={editing}
        onOpenChange={setEditing}
        initial={account.profile}
        onSave={(next) => {
          void account
            .saveProfile(next)
            .then(() => setEditing(false))
            .catch((e) => setError(e.message));
        }}
      />
    </div>
  );
}

function OnlineSetup({
  onCreated,
  onHome,
}: {
  onCreated: (room: OnlineState, invite: string) => void;
  onHome: () => void;
}) {
  const [mode, setMode] = useState<Mode>(() => {
    const deck = new URLSearchParams(location.search).get("deck");
    return games.some((game) => game.id === deck) ? (deck as Mode) : "mix";
  });
  const [heat, setHeat] = useState<Heat>("bold");
  const [rounds, setRounds] = useState(16);
  const [deep, setDeep] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const data = await onlineRequest("/api/online/room", {
        action: "create",
        input: { mode, heat, rounds, deep },
      });
      onCreated(data.room, data.invite);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open a room.");
    } finally {
      setPending(false);
    }
  };
  return (
    <main className="online-setup" id="main">
      <button className="online-back" onClick={onHome}>
        <ArrowLeft size={16} />
        Back to the games
      </button>
      <div className="online-setup-intro">
        <h1>
          Same night.
          <br />
          <em>Any distance.</em>
        </h1>
        <p>
          Open a private room. Send your friend the link.
          <br />
          You’ll each play from your own screen.
        </p>
      </div>
      <form onSubmit={create}>
        <fieldset>
          <legend>What are we playing?</legend>
          <div className="online-game-options">
            <button
              type="button"
              className="online-mix-option"
              aria-pressed={mode === "mix"}
              onClick={() => setMode("mix")}
            >
              Mix all four<span>A bit of everything</span>
            </button>
            {games.map((game) => (
              <button
                type="button"
                key={game.id}
                aria-pressed={mode === game.id}
                onClick={() => setMode(game.id)}
                style={{ "--online-game": game.color } as CSSProperties}
              >
                {game.name}
                <span>{game.min}–12 players</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Choose the mood</legend>
          <div className="online-segments">
            {(
              [
                ["chill", "Chill"],
                ["bold", "Bold"],
                ["afterdark", "After dark"],
              ] as const
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={heat === value}
                onClick={() => setHeat(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="online-field-note">
            {heat === "afterdark"
              ? "Dating, attraction, and a few personal confessions. Everyone gets a pass."
              : heat === "bold"
                ? "Closer friends. Bigger stories."
                : "Ease into it. There’s no rush."}
          </p>
        </fieldset>
        <div className="online-form-row">
          <div>
            <label htmlFor="online-deep">Go deeper</label>
            <p>More honest questions. A little less small talk.</p>
          </div>
          <Switch id="online-deep" checked={deep} onCheckedChange={setDeep} />
        </div>
        <fieldset>
          <legend>Make a night of it</legend>
          <div className="online-segments">
            {[8, 16, 24].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={rounds === n}
                onClick={() => setRounds(n)}
              >
                {n} rounds
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className="online-error" role="alert">
            {error}
          </p>
        )}
        <button className="online-primary" disabled={pending}>
          {pending ? "Opening your room…" : "Create a private room"}
          <ArrowRight size={18} />
        </button>
        <p className="online-verified-note">
          <ShieldCheck size={15} />
          Every player signs in with a verified email.
        </p>
      </form>
    </main>
  );
}

function OnlineTable({
  account,
  roomId,
  invite,
  onLeave,
}: {
  account: OnlineAccount;
  roomId: string;
  invite: string;
  onLeave: () => void;
}) {
  const changeName = useCallback(
    (name: string) => account.saveProfile({ ...account.profile, name }),
    [account],
  );
  const { state, error, pending, action, connection, inviteUrl } =
    useOnlineRoom(roomId, invite, account.profile, changeName);
  const [copied, setCopied] = useState(false);
  const [story, setStory] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      document.querySelector<HTMLInputElement>("#online-invite")?.select();
    }
  };
  const answer = (value: OnlineAnswer) =>
    action("answer", { round: state?.round, answer: value });
  const waiting = !state;
  const host = state?.hostId === account.profile.id;
  const actor = state?.members.find((m) => m.id === state.turnId);
  const mine = state?.turnId === account.profile.id;
  const revealed = state?.phase === "reveal";
  const locked =
    Boolean(state?.yourAnswer) ||
    Boolean(pending) ||
    connection.status !== "connected";
  const minimum = state?.mode === "likely" ? 3 : 2;
  const choiceLabel = (choice: OnlineAnswer) =>
    choice.type === "pass"
      ? "Passed"
      : choice.type === "done"
        ? choice.text || "Story shared"
        : state?.game === "never"
          ? choice.value === "have"
            ? "I have"
            : "Never"
          : state?.game === "rather"
            ? (state.prompt?.options?.[Number(choice.value)] ?? "Choice made")
            : (state?.members.find((m) => m.id === choice.value)?.name ??
              "Player");
  return (
    <main className="online-room" id="main">
      <div className="online-room-toolbar">
        <button className="online-back" onClick={onLeave}>
          <ArrowLeft size={16} />
          Leave room
        </button>
        <span className={`online-connection connection-${connection.status}`}>
          <i />
          {connection.status === "connected"
            ? "Connected"
            : connection.status === "offline"
              ? "Reconnecting needed"
              : "Connecting…"}
        </span>
      </div>
      {error && (
        <div className="online-error online-room-error" role="alert">
          {error}
          <button onClick={connection.reconnect}>Reconnect</button>
        </div>
      )}
      {waiting ? (
        <div className="online-loading">
          <LoaderCircle className="spin" size={28} />
          <h1>Opening your room…</h1>
        </div>
      ) : state.phase === "waiting" ? (
        <section className="online-waiting">
          <div className="online-waiting-copy">
            <h1>
              A chair for
              <br />
              <em>your people.</em>
            </h1>
            <p>
              Send this invitation to your friend. They’ll sign in and join you
              here.
            </p>
            <div className="online-invite">
              <label htmlFor="online-invite">Room invitation</label>
              <div>
                <input
                  id="online-invite"
                  readOnly
                  value={inviteUrl}
                  onFocus={(e) => e.target.select()}
                />
                <button onClick={copy} aria-label="Copy room invitation">
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
            </div>
            <p className="online-field-note">
              Only signed-in accounts with verified emails can join. Treat your
              invite link as private.
            </p>
          </div>
          <div className="online-roster">
            <h2>
              At the table <span>{state.members.length}/12</span>
            </h2>
            <ul>
              {state.members.map((member) => (
                <li key={member.id}>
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
                      {member.id === account.profile.id && <small> you</small>}
                    </strong>
                    <span>
                      <i className={member.online ? "member-connected" : ""} />
                      {member.online ? "Connected" : "Away"} · Email verified
                    </span>
                  </div>
                  {member.id === state.hostId && (
                    <span className="online-host-label">Host</span>
                  )}
                </li>
              ))}
            </ul>
            {host ? (
              <button
                className="online-primary"
                disabled={
                  Boolean(pending) ||
                  state.members.filter((m) => m.online).length < minimum
                }
                onClick={() => void action("start")}
              >
                {pending ? "Starting…" : "Start together"}
                <ArrowRight size={17} />
              </button>
            ) : (
              <p className="online-field-note">
                The host will start when everyone is here.
              </p>
            )}
            {host && state.members.filter((m) => m.online).length < minimum && (
              <p className="online-field-note">
                Waiting for{" "}
                {minimum - state.members.filter((m) => m.online).length} more
                signed-in{" "}
                {minimum - state.members.filter((m) => m.online).length === 1
                  ? "player"
                  : "players"}
                .
              </p>
            )}
          </div>
        </section>
      ) : state.phase === "finished" ? (
        <section className="online-finished">
          <Check size={35} />
          <h1>
            {state.exhausted
              ? "That deck’s all told."
              : "One for the group chat."}
          </h1>
          <p>
            {state.exhausted
              ? "You’ve seen every available card in this pack."
              : "That’s the last round. The conversation can keep going."}
          </p>
          <p>
            {state.round} rounds · {state.members.length} registered players
          </p>
          <button className="online-primary" onClick={onLeave}>
            Start a new night
            <ArrowRight size={17} />
          </button>
        </section>
      ) : (
        <section className="online-play">
          <div className="online-round-heading">
            <span>
              Round {state.round} of {state.rounds}
            </span>
            <span>
              {state.heat === "afterdark"
                ? "After dark"
                : state.heat === "bold"
                  ? "Bold"
                  : "Chill"}
            </span>
          </div>
          {state.phase === "choose" ? (
            <div className="online-choose">
              <h1>
                {mine
                  ? "Your move."
                  : `${actor?.name ?? "Your friend"}’s move.`}
              </h1>
              <p>
                {mine
                  ? "A little honesty, or a little courage?"
                  : "Waiting for them to choose truth or dare."}
              </p>
              {mine && (
                <div className="online-choice-buttons">
                  <button
                    disabled={Boolean(pending)}
                    onClick={() =>
                      void action("choose", {
                        round: state.round,
                        kind: "truth",
                      })
                    }
                  >
                    Truth
                  </button>
                  <button
                    disabled={Boolean(pending)}
                    onClick={() =>
                      void action("choose", {
                        round: state.round,
                        kind: "dare",
                      })
                    }
                  >
                    Dare
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <motion.div
                key={state.prompt?.id}
                className={`online-prompt online-prompt-${state.game}`}
                initial={{ opacity: 0.85, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              >
                <span>
                  {games.find((g) => g.id === state.game)?.name ?? "The card"}
                </span>
                <FlameFrame
                  game={state.game === "mix" ? "truth" : state.game}
                />
                <h1>
                  {state.game === "rather"
                    ? "Would you rather…"
                    : state.prompt?.text}
                </h1>
                {state.game === "truth" && <p>{actor?.name}’s turn</p>}
              </motion.div>
              {revealed ? (
                <div className="online-reveal" aria-live="polite">
                  <h2>The choices are in.</h2>
                  <ul>
                    {state.choices.map((choice) => {
                      const member = state.members.find(
                        (m) => m.id === choice.id,
                      );
                      return (
                        <li key={choice.id}>
                          <ProfileAvatar
                            profile={{
                              avatar: member?.avatar ?? 0,
                              color: member?.color ?? 0,
                            }}
                            size={36}
                          />
                          <div>
                            <strong>{member?.name}</strong>
                            <p>{choiceLabel(choice.answer)}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {host ? (
                    <button
                      className="online-primary"
                      disabled={Boolean(pending)}
                      onClick={() => {
                        setStory("");
                        void action("next", { round: state.round });
                      }}
                    >
                      {state.round === state.rounds
                        ? "Finish the night"
                        : "Next card"}
                      <ArrowRight size={18} />
                    </button>
                  ) : (
                    <p className="online-field-note">
                      The host will deal the next card.
                    </p>
                  )}
                </div>
              ) : (
                <div className="online-answer-area">
                  {state.game === "truth" ? (
                    mine ? (
                      <>
                        <label
                          className="online-story-label"
                          htmlFor="online-story"
                        >
                          Tell your story here, in chat, or by voice.
                        </label>
                        <textarea
                          id="online-story"
                          className="online-story"
                          value={story}
                          onChange={(e) => setStory(e.target.value)}
                          maxLength={500}
                          rows={3}
                          disabled={locked}
                          placeholder="Your words, if you’d like."
                        />
                        <button
                          className="online-primary"
                          disabled={locked}
                          onClick={() =>
                            void answer({ type: "done", text: story })
                          }
                        >
                          {state.prompt?.kind === "dare"
                            ? "Done"
                            : "I’ve answered"}
                          <Check size={18} />
                        </button>
                      </>
                    ) : (
                      <p className="online-wait-status">
                        Waiting for {actor?.name} to answer.
                      </p>
                    )
                  ) : (
                    <div className="online-choice-buttons">
                      {state.game === "rather"
                        ? state.prompt?.options?.map((option, index) => (
                            <button
                              key={option}
                              disabled={locked}
                              aria-pressed={state.yourAnswer?.value === index}
                              onClick={() =>
                                void answer({ type: "choice", value: index })
                              }
                            >
                              {option}
                            </button>
                          ))
                        : state.game === "never"
                          ? (
                              [
                                ["have", "I have"],
                                ["never", "Never"],
                              ] as const
                            ).map(([value, label]) => (
                              <button
                                key={value}
                                disabled={locked}
                                aria-pressed={state.yourAnswer?.value === value}
                                onClick={() =>
                                  void answer({ type: "choice", value })
                                }
                              >
                                {label}
                              </button>
                            ))
                          : state.members.map((member) => (
                              <button
                                key={member.id}
                                disabled={locked}
                                aria-pressed={
                                  state.yourAnswer?.value === member.id
                                }
                                onClick={() =>
                                  void answer({
                                    type: "choice",
                                    value: member.id,
                                  })
                                }
                              >
                                <ProfileAvatar
                                  profile={{
                                    avatar: member.avatar ?? 0,
                                    color: member.color ?? 0,
                                  }}
                                  size={28}
                                />
                                {member.name}
                              </button>
                            ))}
                    </div>
                  )}
                  {state.yourAnswer ? (
                    <p className="online-wait-status" role="status">
                      <ShieldCheck size={16} />
                      Your choice is locked in.{" "}
                      {state.game !== "truth" &&
                        `${state.responded.length} of ${state.members.length} have answered.`}
                    </p>
                  ) : (
                    (state.game !== "truth" || mine) && (
                      <button
                        className="account-text-button"
                        disabled={locked}
                        onClick={() => void answer({ type: "pass" })}
                      >
                        Pass this card
                      </button>
                    )
                  )}
                  {state.game !== "truth" && (
                    <p className="online-field-note">
                      Choices stay private until everyone answers.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
          <div
            className="online-playing-roster"
            aria-label="Players in this room"
          >
            {state.members.map((member) => (
              <span key={member.id}>
                <ProfileAvatar
                  profile={{
                    avatar: member.avatar ?? 0,
                    color: member.color ?? 0,
                  }}
                  size={28}
                />
                {member.name}
                <i className={member.online ? "member-connected" : ""} />
                {state.responded.includes(member.id) && <Check size={13} />}
              </span>
            ))}
          </div>
          {host && state.phase !== "reveal" && (
            <button
              className="online-pass-round"
              disabled={Boolean(pending)}
              onClick={() => {
                setStory("");
                void action("skip", { round: state.round });
              }}
            >
              Pass the whole round
              <ArrowRight size={15} />
            </button>
          )}
        </section>
      )}
      {state && <ChatDock room={connection} key={roomId} />}
    </main>
  );
}
