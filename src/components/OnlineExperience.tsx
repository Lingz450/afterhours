import { FlameFrame } from "./FlameFrame";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  LogOut,
  ShieldCheck,
  Users,
  Hand,
} from "lucide-react";
import { games, partyGameIds } from "../data/prompts";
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
import { ConnectionRound } from "./ConnectionRound";
import { BothSidesRound } from "./BothSidesRound";
import { PartyRound } from "./PartyRound";
import { ShareCard } from "./ShareCard";
import { ThemeToggle } from "./ThemeToggle";
import { ConnectionNotice, PresenceLine, PresenceNote } from "./RoomNotice";
import type { NoticeAction } from "../lib/room-status";
import { NextGame } from "./NextGame";
import "../compact-rooms.css";
import "../group-rooms.css";
import { shareSpecFromRoom } from "../lib/share-card";
import { RoomSetup } from "./RoomSetup";
import { RoomWaiting } from "./RoomWaiting";
import { TableLoader } from "./TableLoading";
import { FindPlayers, type FinderTab } from "./FindPlayers";
import { useDiscovery } from "../lib/use-discovery";
import { LastCall } from "./LastCall";
import { NightTools, type ChatIntent } from "./NightTools";
import { NightEnd } from "./NightEnd";
import { CompanionPicker } from "./CompanionPicker";
import { CompanionHub } from "./CompanionHub";
import { CompanionName } from "./CompanionIdentity";
import { RoomCompanionControls } from "./RoomCompanionControls";
import type { CompanionPersona } from "../lib/companions";
import { CommunityHub } from "./CommunityHub";
import { ReportPicker, SafetyReport } from "./SafetyReport";
import "../online.css";
import "../auth-design.css";
import "../room-studio.css";
import "../room-spacing.css";
import "../room-notices.css";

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
  const [findingPlayers, setFindingPlayers] = useState(
    () => new URLSearchParams(location.search).get("intent") === "find",
  );
  const [finderTab, setFinderTab] = useState<FinderTab>("people");
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [pickingCompanion, setPickingCompanion] = useState(
    () => new URLSearchParams(location.search).get("intent") === "companion",
  );
  const [companionHubOpen, setCompanionHubOpen] = useState(
    new URLSearchParams(location.search).get("intent") === "companion-memory",
  );
  const [selectedCompanion, setSelectedCompanion] = useState<{
    persona: CompanionPersona;
    memoryEnabled: boolean;
  } | null>(null);
  const showPlayers = () => {
    setFinderTab("people");
    setFindingPlayers(true);
  };
  const discovery = useDiscovery(account.profile.id);
  const nudges =
    discovery.data?.requests.filter(
      (request) =>
        request.direction === "incoming" && request.status === "pending",
    ) ?? [];
  const acceptedNudge = discovery.data?.requests.find(
    (request) =>
      request.direction === "outgoing" &&
      request.status === "accepted" &&
      request.roomId &&
      request.roomId !== roomId,
  );
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [roomId]);
  const enter = (room: Pick<OnlineState, "id">, token: string) => {
    setRoomId(room.id);
    setInvite(token);
    history.replaceState(
      null,
      "",
      `/?online=${room.id}${token ? `&invite=${encodeURIComponent(token)}` : ""}`,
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
          <ThemeToggle />
          <button
            className="discovery-launch"
            onClick={() => setCompanionHubOpen(true)}
          >
            AI companions
          </button>
          <button
            className="discovery-launch"
            onClick={() => setPeopleOpen(true)}
          >
            Your people
          </button>
          <button
            className="discovery-launch"
            aria-label="Find players"
            onClick={showPlayers}
          >
            <Users size={17} />
            <span>Find players</span>
            {nudges.length > 0 && (
              <b aria-label={`${nudges.length} pending nudges`}>
                {nudges.length}
              </b>
            )}
          </button>
          <button
            className="online-profile"
            aria-label={`Your online profile: ${account.profile.name}`}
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
                await discovery.action("away");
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
      {discovery.data?.discoveryChosen === false && (
        <div className="discovery-banner" role="status">
          <p>
            Your profile is hidden from Find players until you choose otherwise.
          </p>
          <button onClick={showPlayers}>Choose discovery settings</button>
        </div>
      )}
      {!findingPlayers && (nudges.length > 0 || acceptedNudge) && (
        <div className="discovery-banner" role="status">
          <Hand size={18} />
          <p>
            {acceptedNudge
              ? `${acceptedNudge.player.name} accepted your nudge.`
              : `${nudges[0].player.name} sent you a nudge.${nudges.length > 1 ? ` +${nudges.length - 1} more` : ""}`}
          </p>
          <button
            onClick={() => {
              if (
                acceptedNudge?.roomId &&
                (!discovery.data?.busy ||
                  discovery.data.activeRoomId === acceptedNudge?.roomId)
              )
                enter({ id: acceptedNudge.roomId }, "");
              else {
                setFinderTab("nudges");
                setFindingPlayers(true);
              }
            }}
          >
            {acceptedNudge &&
            (!discovery.data?.busy ||
              discovery.data.activeRoomId === acceptedNudge?.roomId)
              ? "Open table"
              : "View nudges"}
            <ArrowRight size={15} />
          </button>
        </div>
      )}
      {roomId ? (
        <OnlineTable
          key={roomId}
          account={account}
          roomId={roomId}
          invite={invite}
          onLeave={leave}
          onHome={home}
          onFind={() => {
            leave();
            showPlayers();
          }}
          onEnter={(id) => enter({ id }, "")}
          onPeople={() => setPeopleOpen(true)}
        />
      ) : (
        <RoomSetup
          onCreated={enter}
          onHome={onHome}
          onFindPlayers={showPlayers}
          companion={selectedCompanion}
          onChooseCompanion={() => setPickingCompanion(true)}
        />
      )}
      <CompanionPicker
        open={pickingCompanion}
        onOpenChange={setPickingCompanion}
        onChoose={(persona, memoryEnabled) => {
          setSelectedCompanion({ persona, memoryEnabled });
          setPickingCompanion(false);
        }}
      />
      <CompanionHub
        open={companionHubOpen}
        onClose={() => setCompanionHubOpen(false)}
        onPick={() => {
          setCompanionHubOpen(false);
          setPickingCompanion(true);
        }}
        onEnter={(id) => enter({ id }, "")}
      />
      <FindPlayers
        open={findingPlayers}
        onOpenChange={setFindingPlayers}
        connection={discovery}
        tab={finderTab}
        onTabChange={setFinderTab}
        onEnter={(id) => enter({ id }, "")}
      />
      <CommunityHub
        onCompanions={() => setPickingCompanion(true)}
        open={peopleOpen}
        onClose={() => setPeopleOpen(false)}
        onEnter={(id) => enter({ id }, "")}
        onFind={showPlayers}
      />
      <ProfileSettings
        key={profileKey}
        open={editing}
        onOpenChange={setEditing}
        initial={account.profile}
        onCompanionMemory={() => {
          setEditing(false);
          setCompanionHubOpen(true);
        }}
        onSave={(next) => {
          return account.saveProfile(next).then(() => setEditing(false));
        }}
      />
    </div>
  );
}

function OnlineTable({
  account,
  roomId,
  invite,
  onLeave,
  onHome,
  onFind,
  onEnter,
  onPeople,
}: {
  account: OnlineAccount;
  roomId: string;
  invite: string;
  onLeave: () => void;
  onHome: () => void;
  onFind: () => void;
  onEnter: (id: string) => void;
  onPeople: () => void;
}) {
  const changeName = useCallback(
    (name: string) => account.saveProfile({ ...account.profile, name }),
    [account],
  );
  const {
    state,
    error,
    dismissError,
    pending,
    action,
    connection,
    inviteUrl,
    notice,
    presence,
  } = useOnlineRoom(roomId, invite, account.profile, changeName);
  // The one next step a message offers, done.
  const noticeAction = (kind: NoticeAction) => {
    if (kind === "reconnect" || kind === "rejoin") connection.reconnect();
    else if (kind === "reload") location.reload();
    else if (kind === "newRoom") onLeave();
    else if (kind === "find") onFind();
    else onHome();
  };
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(timer);
  }, [copied]);
  const [story, setStory] = useState("");
  const [chatIntent, setChatIntent] = useState<ChatIntent>();
  // Reporting a player: with more than one other person at the table, you pick who.
  const [reporting, setReporting] = useState<"pick" | string | null>(null);
  useEffect(() => {
    if (state?.product?.rematchRoomId) onEnter(state.product.rematchRoomId);
  }, [state?.product?.rematchRoomId, onEnter]);
  // Choice games: pick, change your mind, then submit. A submitted answer can
  // still be changed until everyone has answered.
  const [pick, setPick] = useState<{
    key: string;
    value: string | number | null;
    changing: boolean;
  } | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      document.querySelector<HTMLInputElement>("#online-invite")?.select();
    }
  };
  // The selection belongs to one round, so a new round starts with none.
  const roundKey = `${state?.id}-${state?.round}`;
  const current = pick?.key === roundKey ? pick : null;
  const picked = current?.value ?? null;
  const changing = current?.changing ?? false;
  const setPicked = (value: string | number | null) =>
    setPick({ key: roundKey, value, changing });
  const setChanging = (next: boolean) =>
    setPick({ key: roundKey, value: picked, changing: next });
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
  const busy = Boolean(pending) || connection.status !== "connected";
  const answered = Boolean(state?.yourAnswer);
  const picking = !answered || changing;
  const chosen = picking ? picked : (state?.yourAnswer?.value ?? null);
  const minimum = state?.minPlayers ?? 2;
  // Who is playing this round. Someone who joined during it watches, and plays
  // from the next card.
  const players = state?.players ?? state?.members.map((m) => m.id) ?? [];
  const watching = Boolean(state) && !players.includes(state?.you ?? "");
  const playing = state?.members.filter((m) => players.includes(m.id)) ?? [];
  const others = state?.members.filter((m) => m.id !== state.you) ?? [];
  const choiceLabel = (choice: OnlineAnswer) =>
    choice.type === "pass" ? (
      "Passed"
    ) : choice.type === "done" ? (
      choice.text || "Story shared"
    ) : state?.game === "never" ? (
      choice.value === "have" ? (
        "I have"
      ) : (
        "Never"
      )
    ) : state?.game === "rather" ? (
      (state.prompt?.options?.[Number(choice.value)] ?? "Choice made")
    ) : (
      <CompanionName
        person={state?.members.find((m) => m.id === choice.value)}
        fallback="Player"
      />
    );
  return (
    <main
      className={`online-room room-mood-${state?.heat ?? "chill"}`}
      id="main"
    >
      <div className="online-room-toolbar">
        <button className="online-back" onClick={onLeave}>
          <ArrowLeft size={16} />
          Leave room
        </button>
        <span
          className={`online-connection connection-${connection.status}`}
          data-connection={connection.status}
        >
          <i />
          {connection.status === "connected"
            ? "Connected"
            : connection.status === "connecting"
              ? "Connecting…"
              : notice?.tone === "attention"
                ? "Not connected"
                : "Reconnecting…"}
        </span>
        {others.length > 0 && (
          <button
            className="account-text-button"
            onClick={() =>
              setReporting(others.length === 1 ? others[0].id : "pick")
            }
          >
            Report player
          </button>
        )}
      </div>
      {presence && <PresenceLine presence={presence} />}
      {notice && state && (
        <ConnectionNotice notice={notice} onAction={noticeAction} />
      )}
      {error && !notice && (
        <div className="room-action-note" role="status">
          <span>{error}</span>
          <button onClick={dismissError}>Dismiss</button>
        </div>
      )}
      {state && (
        <RoomCompanionControls
          state={state}
          onRefresh={() => {
            void action("poll");
          }}
        />
      )}
      {waiting ? (
        notice?.tone === "attention" ? (
          <ConnectionNotice
            notice={notice}
            onAction={noticeAction}
            variant="page"
          />
        ) : (
          <TableLoader
            compact
            title="Opening your room…"
            description={
              notice
                ? `${notice.title} ${notice.detail ?? ""}`.trim()
                : "Connecting to your private table."
            }
          />
        )
      ) : state.phase === "waiting" ? (
        <RoomWaiting
          state={state}
          you={account.profile.id}
          inviteUrl={inviteUrl}
          copied={copied}
          onCopy={() => void copy()}
          onStart={() => void action("start")}
          pending={Boolean(pending)}
          minimum={minimum}
          // Once every seat is taken there is nobody left to invite.
          canInvite={
            Boolean(invite) &&
            state.members.length <
              (games.find((g) => g.id === state.mode)?.max ??
                state.capacity ??
                8)
          }
        />
      ) : state.phase === "finished" &&
        state.product &&
        state.product.version >= 3 ? (
        <NightEnd
          state={state}
          action={action}
          pending={Boolean(pending)}
          onLeave={onLeave}
          onPeople={onPeople}
        />
      ) : state.phase === "finished" ? (
        <section className="online-finished">
          <Check size={35} />
          <h1>
            {state.exhausted
              ? "That deck’s all told."
              : state.members.length === 2
                ? "One for you two."
                : "One for the table."}
          </h1>
          <p>
            {state.exhausted
              ? "You’ve seen every available card in this pack."
              : "That’s the last round. The conversation can keep going."}
          </p>
          <p>
            {state.round} rounds · {state.members.length} registered players
          </p>
          {state.you === state.hostId ? (
            <NextGame
              state={state}
              action={action}
              pending={Boolean(pending)}
            />
          ) : (
            <p className="online-finished-wait" role="status">
              Waiting for{" "}
              {state.members.find((m) => m.id === state.hostId)?.name ??
                "your host"}{" "}
              to pick what’s next. You’re still in the room, and the chat is
              right here.
            </p>
          )}
          <button
            className="account-text-button online-finished-leave"
            onClick={onLeave}
          >
            Leave the room
          </button>
        </section>
      ) : (
        <div className="online-play-frame">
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
            {presence && state.phase !== "reveal" && (
              <PresenceNote
                presence={presence}
                pending={Boolean(pending)}
                onPass={() => {
                  setStory("");
                  void action("skip", { round: state.round });
                }}
              />
            )}
            {state.game === "lastcall" ? (
              <LastCall
                state={state}
                action={action}
                pending={Boolean(pending)}
              />
            ) : state.game === "bothsides" ? (
              <BothSidesRound
                key={`${state.id}-${state.round}`}
                state={state}
                action={action}
                pending={Boolean(pending)}
                connected={connection.status === "connected"}
              />
            ) : (partyGameIds as string[]).includes(state.game) ? (
              <PartyRound
                key={`${state.id}-${state.round}`}
                state={state}
                action={action}
                pending={Boolean(pending)}
                connected={connection.status === "connected"}
                onChat={(mode) => setChatIntent({ mode, key: Date.now() })}
              />
            ) : ["lies", "knowme", "together"].includes(state.game) ? (
              <ConnectionRound
                key={`${state.id}-${state.round}`}
                state={state}
                action={action}
                pending={Boolean(pending)}
                connected={connection.status === "connected"}
                onChat={(mode) => setChatIntent({ mode, key: Date.now() })}
              />
            ) : state.phase === "choose" ? (
              <div className="online-choose">
                <h1>
                  {mine ? (
                    "Your move."
                  ) : (
                    <>
                      <CompanionName person={actor} fallback="Another player" />
                      ’s move.
                    </>
                  )}
                </h1>
                <p>
                  {mine
                    ? "A little honesty, or a little courage?"
                    : `Waiting for ${others.length > 1 ? (actor?.name ?? "them") : "them"} to choose truth or dare.`}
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
                  {state.game === "truth" && (
                    <p>
                      <CompanionName person={actor} />
                      ’s turn
                    </p>
                  )}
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
                                photo: member?.photo,
                                avatar: member?.avatar ?? 0,
                                color: member?.color ?? 0,
                              }}
                              size={36}
                            />
                            <div>
                              <strong>
                                <CompanionName person={member} />
                              </strong>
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
                    {watching && (
                      <p className="online-wait-status" role="status">
                        <Eye size={16} />
                        You joined during this round, so you’ll watch this one
                        and play from the next card.
                      </p>
                    )}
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
                          Waiting for <CompanionName person={actor} /> to
                          answer.
                        </p>
                      )
                    ) : (
                      <div className="online-choice-buttons" hidden={watching}>
                        {state.game === "rather"
                          ? state.prompt?.options?.map((option, index) => (
                              <button
                                key={option}
                                disabled={busy || !picking}
                                aria-pressed={chosen === index}
                                onClick={() => setPicked(index)}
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
                                  disabled={busy || !picking}
                                  aria-pressed={chosen === value}
                                  onClick={() => setPicked(value)}
                                >
                                  {label}
                                </button>
                              ))
                            : playing.map((member) => (
                                <button
                                  key={member.id}
                                  disabled={busy || !picking}
                                  aria-pressed={chosen === member.id}
                                  onClick={() => setPicked(member.id)}
                                >
                                  <ProfileAvatar
                                    profile={{
                                      photo: member.photo,
                                      avatar: member.avatar ?? 0,
                                      color: member.color ?? 0,
                                    }}
                                    size={28}
                                  />
                                  <CompanionName person={member} />
                                </button>
                              ))}
                      </div>
                    )}
                    {watching ? null : state.game === "truth" ? (
                      state.yourAnswer ? (
                        <p className="online-wait-status" role="status">
                          <ShieldCheck size={16} />
                          Your choice is locked in.
                        </p>
                      ) : (
                        mine && (
                          <button
                            className="account-text-button"
                            disabled={locked}
                            onClick={() => void answer({ type: "pass" })}
                          >
                            Pass this card
                          </button>
                        )
                      )
                    ) : picking ? (
                      <div className="online-submit">
                        <button
                          className="online-primary"
                          disabled={busy || picked === null}
                          onClick={() => {
                            if (picked === null) return;
                            void answer({ type: "choice", value: picked });
                            setChanging(false);
                          }}
                        >
                          Submit answer <Check size={16} />
                        </button>
                        {changing ? (
                          <button
                            className="account-text-button"
                            disabled={busy}
                            onClick={() => setChanging(false)}
                          >
                            Keep my first answer
                          </button>
                        ) : (
                          <button
                            className="account-text-button"
                            disabled={busy}
                            onClick={() => void answer({ type: "pass" })}
                          >
                            Pass this card
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="online-submit">
                        <p className="online-wait-status" role="status">
                          <ShieldCheck size={16} />
                          Your answer is in.{" "}
                          {`${state.responded.length} of ${playing.length} have answered. You can change it until everyone has.`}
                        </p>
                        {state.yourAnswer?.type === "choice" && (
                          <button
                            className="account-text-button"
                            disabled={busy}
                            onClick={() =>
                              setPick({
                                key: roundKey,
                                value: state.yourAnswer?.value ?? null,
                                changing: true,
                              })
                            }
                          >
                            Change my answer
                          </button>
                        )}
                      </div>
                    )}
                    {state.game !== "truth" && !watching && (
                      <p className="online-field-note">
                        Choices stay private until everyone submits.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
            <ShareCard spec={shareSpecFromRoom(state)} />
            {state.game !== "lastcall" && (
              <div
                className="online-playing-roster"
                aria-label="Players in this room"
              >
                {state.members.map((member) => (
                  <span key={member.id}>
                    <ProfileAvatar
                      profile={{
                        photo: member.photo,
                        avatar: member.avatar ?? 0,
                        color: member.color ?? 0,
                      }}
                      size={28}
                    />
                    <CompanionName person={member} />
                    <i
                      className={member.online ? "member-connected" : ""}
                      title={
                        member.isCompanion &&
                        state.companion?.status === "thinking"
                          ? "Thinking…"
                          : member.online
                            ? "Connected"
                            : "Away"
                      }
                    />
                    <span className="sr-only">
                      {member.isCompanion &&
                      state.companion?.status === "thinking"
                        ? "Thinking…"
                        : member.online
                          ? "Connected"
                          : "Away"}
                    </span>
                    {!players.includes(member.id) && (
                      <small className="roster-watching">Joins next card</small>
                    )}
                    {state.responded.includes(member.id) && <Check size={13} />}
                  </span>
                ))}
              </div>
            )}
            {state.game !== "lastcall" && (
              <NightTools
                state={state}
                action={action}
                pending={Boolean(pending)}
                onChat={(mode) => setChatIntent({ mode, key: Date.now() })}
              />
            )}
            {host && state.game !== "lastcall" && state.phase !== "reveal" && (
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
        </div>
      )}
      {state && <ChatDock room={connection} key={roomId} intent={chatIntent} />}
      {reporting === "pick" && state && (
        <ReportPicker
          people={others}
          onPick={setReporting}
          onClose={() => setReporting(null)}
        />
      )}
      {reporting && reporting !== "pick" && state && (
        <SafetyReport
          player={state.members.find((m) => m.id === reporting) ?? others[0]}
          roomId={roomId}
          onClose={() => setReporting(null)}
        />
      )}
    </main>
  );
}
