import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  Bell,
  Check,
  Hand,
  Search,
  Users,
  X,
} from "lucide-react";
import { Modal } from "./Modal";
import { Switch } from "./ui/switch";
import { ProfileAvatar } from "./ProfileSettings";
import { onlineRequest } from "../lib/account";
import { games, type Heat, type Mode } from "../data/prompts";
import type { OnlineProfile } from "./AccountGate";
import type {
  DiscoveredPlayer,
  DiscoveryConnection,
  NudgeConfig,
  PlayRequest,
} from "../lib/use-discovery";
import "../discovery.css";

const gameName = (mode: Mode) =>
  games.find((game) => game.id === mode)?.name ?? "Mix it up";
const moodName = (heat: Heat) =>
  heat === "afterdark" ? "After dark" : heat === "bold" ? "Bold" : "Chill";
function NudgeDetails({ config }: { config: NudgeConfig }) {
  return (
    <p className="nudge-details">
      {gameName(config.mode)} · {moodName(config.heat)} · {config.rounds} rounds
      {config.deep ? " · Go deeper" : ""}
    </p>
  );
}

export type FinderTab = "people" | "nudges" | "blocked";

export function FindPlayers({
  open,
  onOpenChange,
  connection,
  onEnter,
  tab,
  onTabChange: setTab,
}: {
  tab: FinderTab;
  onTabChange: (tab: FinderTab) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  connection: DiscoveryConnection;
  onEnter: (roomId: string) => void;
}) {
  const { data, error, pending, action } = connection;
  const [search, setSearch] = useState("");
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [offset, setOffset] = useState(0);
  const [players, setPlayers] = useState<DiscoveredPlayer[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [notice, setNotice] = useState("");
  const [config, setConfig] = useState<NudgeConfig>({
    mode: "mix",
    edition: 2,
    heat: "chill",
    rounds: 8,
    deep: false,
  });
  const [blocking, setBlocking] = useState<OnlineProfile | null>(null);
  const listSequence = useRef(0);
  const listAbort = useRef<AbortController | null>(null);
  const incoming =
    data?.requests.filter(
      (request) =>
        request.direction === "incoming" && request.status === "pending",
    ) ?? [];
  const fetchPlayers = useCallback(async () => {
    const at = ++listSequence.current;
    listAbort.current?.abort();
    const abort = new AbortController();
    listAbort.current = abort;
    setLoading(true);
    try {
      const result = await onlineRequest(
        `/api/online/players?q=${encodeURIComponent(search.trim())}&online=${onlineOnly}&offset=${offset}`,
        undefined,
        abort.signal,
      );
      if (abort.signal.aborted || at !== listSequence.current) return;
      setPlayers(result.players);
      setMore(result.hasMore);
      setListError("");
    } catch (error) {
      if (!abort.signal.aborted)
        setListError(
          error instanceof Error ? error.message : "Could not load players.",
        );
    } finally {
      if (!abort.signal.aborted && at === listSequence.current)
        setLoading(false);
    }
  }, [search, onlineOnly, offset]);
  useEffect(() => {
    if (!open || tab !== "people") return;
    const delay = setTimeout(() => void fetchPlayers(), 300);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void fetchPlayers();
    }, 20000);
    return () => {
      clearTimeout(delay);
      clearInterval(timer);
      listAbort.current?.abort();
    };
  }, [open, tab, fetchPlayers]);
  const act = async (
    name: string,
    input: Record<string, unknown>,
    success?: string,
  ) => {
    setNotice("");
    const next = await action(name, input);
    if (next && success) setNotice(success);
    if (next && tab === "people") void fetchPlayers();
    return next;
  };
  const enter = (roomId: string) => {
    onOpenChange(false);
    onEnter(roomId);
  };
  const respond = async (
    request: PlayRequest,
    name: "accept" | "decline" | "cancel",
  ) => {
    const next = await act(
      name,
      { requestId: request.id },
      name === "decline"
        ? "Nudge declined."
        : name === "cancel"
          ? "Nudge cancelled."
          : undefined,
    );
    const accepted = next?.requests.find((item) => item.id === request.id);
    if (name === "accept" && accepted?.roomId) enter(accepted.roomId);
  };
  const blockedIds = new Set(data?.blocked.map((player) => player.id));
  const pendingFor = (id: string) =>
    data?.requests.find(
      (request) => request.player.id === id && request.status === "pending",
    );
  const requestRow = (request: PlayRequest) => (
    <li className="nudge-row" key={request.id}>
      <ProfileAvatar profile={request.player} size={42} />
      <div className="discovery-person-copy">
        <h3>{request.player.name}</h3>
        <p>
          {request.direction === "incoming"
            ? "Wants to play with you"
            : "You sent a nudge"}
        </p>
        <NudgeDetails config={request.config} />
      </div>
      <div className="nudge-row-actions">
        {request.status === "pending" ? (
          request.direction === "incoming" ? (
            <>
              <button
                className="discovery-primary"
                disabled={Boolean(pending) || data?.busy}
                onClick={() => void respond(request, "accept")}
              >
                <Check size={15} />
                Accept
              </button>
              <button
                className="discovery-secondary"
                disabled={Boolean(pending)}
                onClick={() => void respond(request, "decline")}
              >
                <X size={15} />
                Decline
              </button>
            </>
          ) : (
            <>
              <span className="nudge-state">Waiting for a reply</span>
              <button
                className="discovery-text"
                disabled={Boolean(pending)}
                onClick={() => void respond(request, "cancel")}
              >
                Cancel nudge
              </button>
            </>
          )
        ) : request.status === "accepted" && request.roomId ? (
          <button
            className="discovery-primary"
            disabled={
              Boolean(pending) ||
              (data?.busy && data.activeRoomId !== request.roomId)
            }
            onClick={() => enter(request.roomId!)}
          >
            Open table
            <ArrowRight size={15} />
          </button>
        ) : (
          <span className="nudge-state">
            {request.status === "declined"
              ? "Not this time"
              : request.status === "cancelled"
                ? "Cancelled"
                : request.status === "expired"
                  ? "Expired"
                  : "Table closed"}
          </span>
        )}
        <button
          className="discovery-block"
          aria-label={`Block ${request.player.name}`}
          title={`Block ${request.player.name}`}
          onClick={() => setBlocking(request.player)}
        >
          <Ban size={16} />
        </button>
      </div>
    </li>
  );
  return (
    <>
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        title="Find your next player."
        description="A familiar face or someone new. Start with a nudge."
        className="discovery-dialog"
      >
        <div className="discovery-visibility">
          <div>
            <label htmlFor="discovery-visible">Let people find me</label>
            <p>
              Shows your name, avatar, bio and online status to signed-in
              players. Your email stays hidden.
            </p>
          </div>
          <Switch
            id="discovery-visible"
            checked={data?.discoverable ?? false}
            disabled={!data || Boolean(pending)}
            onCheckedChange={(visible) =>
              void act(
                "visibility",
                { visible },
                visible
                  ? "You’re now on the player list."
                  : "You’re hidden. Pending nudges have been cancelled.",
              )
            }
          />
        </div>
        <div
          className="discovery-tabs"
          role="tablist"
          aria-label="Find players"
          onKeyDown={(event) => {
            const tabs: FinderTab[] = ["people", "nudges", "blocked"];
            const step =
              event.key === "ArrowRight"
                ? 1
                : event.key === "ArrowLeft"
                  ? -1
                  : 0;
            const next =
              event.key === "Home"
                ? tabs[0]
                : event.key === "End"
                  ? tabs[2]
                  : step
                    ? tabs[
                        (tabs.indexOf(tab) + step + tabs.length) % tabs.length
                      ]
                    : null;
            if (!next) return;
            event.preventDefault();
            setTab(next);
            document.getElementById(`discovery-${next}-tab`)?.focus();
          }}
        >
          <button
            id="discovery-people-tab"
            role="tab"
            aria-selected={tab === "people"}
            tabIndex={tab === "people" ? 0 : -1}
            aria-controls="discovery-people"
            onClick={() => setTab("people")}
          >
            <Users size={16} />
            People
          </button>
          <button
            id="discovery-nudges-tab"
            role="tab"
            aria-selected={tab === "nudges"}
            tabIndex={tab === "nudges" ? 0 : -1}
            aria-controls="discovery-nudges"
            onClick={() => setTab("nudges")}
          >
            <Bell size={16} />
            Nudges{incoming.length > 0 && <span>{incoming.length}</span>}
          </button>
          <button
            id="discovery-blocked-tab"
            role="tab"
            aria-selected={tab === "blocked"}
            tabIndex={tab === "blocked" ? 0 : -1}
            aria-controls="discovery-blocked"
            onClick={() => setTab("blocked")}
          >
            <Ban size={16} />
            Blocked
          </button>
        </div>
        {error && (
          <p className="online-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="discovery-notice" role="status">
            {notice}
          </p>
        )}
        {!data && !error && (
          <p className="discovery-empty" role="status">
            Getting your nudges…
          </p>
        )}
        {tab === "people" && (
          <section
            id="discovery-people"
            role="tabpanel"
            aria-labelledby="discovery-people-tab"
          >
            <div className="discovery-search-row">
              <label className="discovery-search">
                <Search size={17} />
                <span className="sr-only">Find a player</span>
                <input
                  value={search}
                  maxLength={40}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setOffset(0);
                  }}
                  placeholder="Search names"
                />
              </label>
              <label className="discovery-online-filter">
                <input
                  type="checkbox"
                  checked={onlineOnly}
                  onChange={(event) => {
                    setOnlineOnly(event.target.checked);
                    setOffset(0);
                  }}
                />
                Online only
              </label>
            </div>
            <details className="discovery-game-options">
              <summary>
                <Hand size={16} />
                <span>
                  Your nudge: {gameName(config.mode)} · {moodName(config.heat)}{" "}
                  · {config.rounds} rounds
                </span>
                <span className="discovery-option-change">Change</span>
              </summary>
              <div className="discovery-config">
                <label>
                  Game
                  <select
                    value={config.mode}
                    onChange={(event) =>
                      setConfig((old) => ({
                        ...old,
                        mode: event.target.value as Mode,
                      }))
                    }
                  >
                    <option value="mix">Mix all seven</option>
                    {games.map((game) => (
                      <option key={game.id} value={game.id}>
                        {game.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Mood
                  <select
                    value={config.heat}
                    onChange={(event) =>
                      setConfig((old) => ({
                        ...old,
                        heat: event.target.value as Heat,
                      }))
                    }
                  >
                    <option value="chill">Chill</option>
                    <option value="bold">Bold</option>
                    <option value="afterdark">After dark</option>
                  </select>
                </label>
                <label>
                  Rounds
                  <select
                    value={config.rounds}
                    onChange={(event) =>
                      setConfig((old) => ({
                        ...old,
                        rounds: Number(event.target.value),
                      }))
                    }
                  >
                    {[8, 16, 24].map((rounds) => (
                      <option key={rounds}>{rounds}</option>
                    ))}
                  </select>
                </label>
                <label className="discovery-deep">
                  <input
                    type="checkbox"
                    checked={config.deep}
                    onChange={(event) =>
                      setConfig((old) => ({
                        ...old,
                        deep: event.target.checked,
                      }))
                    }
                  />
                  Go deeper
                </label>
              </div>
              {config.heat === "afterdark" && (
                <p className="discovery-mood-note">
                  After dark includes sexual questions. They’ll see this mood
                  before accepting.
                </p>
              )}
            </details>
            {!data?.discoverable && (
              <p className="discovery-help">
                Turn on “Let people find me” when you’re ready to send or
                receive nudges.
              </p>
            )}
            {data?.busy && (
              <p className="discovery-help">
                You’re in a room. Leave that table before starting another.
              </p>
            )}
            {listError ? (
              <div className="discovery-empty">
                <p role="alert">{listError}</p>
                <button
                  className="discovery-secondary"
                  onClick={() => void fetchPlayers()}
                >
                  Try again
                </button>
              </div>
            ) : loading && players.length === 0 ? (
              <p className="discovery-empty" role="status">
                Finding players…
              </p>
            ) : players.filter((player) => !blockedIds.has(player.id))
                .length === 0 ? (
              <div className="discovery-empty">
                <Users size={28} />
                <h3>
                  {search
                    ? "No names match yet."
                    : onlineOnly
                      ? "No one’s online right now."
                      : "You could be the first."}
                </h3>
                <p>
                  {search
                    ? "Try another name."
                    : onlineOnly
                      ? "Turn off the filter to nudge someone for later."
                      : "People who choose to be found will appear here."}
                </p>
              </div>
            ) : (
              <ul
                className="discovery-player-list"
                aria-label="Players"
                aria-busy={loading}
              >
                {players
                  .filter((player) => !blockedIds.has(player.id))
                  .map((player) => {
                    const waiting = pendingFor(player.id);
                    return (
                      <li key={player.id} className="discovery-player">
                        <ProfileAvatar profile={player} size={44} />
                        <div className="discovery-person-copy">
                          <h3>{player.name}</h3>
                          <span
                            className={`player-status ${player.online ? "is-online" : ""}`}
                          >
                            <i />
                            {player.busy
                              ? "In a room"
                              : player.online
                                ? "Online"
                                : "Offline"}
                          </span>
                          {player.bio && <p>{player.bio}</p>}
                        </div>
                        <div className="discovery-player-actions">
                          <button
                            className={
                              waiting
                                ? "discovery-secondary"
                                : "discovery-primary"
                            }
                            disabled={
                              Boolean(pending) ||
                              (!waiting &&
                                (!data?.discoverable ||
                                  data.busy ||
                                  player.busy))
                            }
                            onClick={() => {
                              if (waiting) setTab("nudges");
                              else
                                void act(
                                  "nudge",
                                  { playerId: player.id, config },
                                  `Nudge sent to ${player.name}. They can accept or decline.`,
                                );
                            }}
                          >
                            {waiting ? (
                              waiting.direction === "incoming" ? (
                                "Reply to nudge"
                              ) : (
                                "Nudge sent"
                              )
                            ) : (
                              <>
                                <Hand size={15} />
                                Nudge
                              </>
                            )}
                          </button>
                          <button
                            className="discovery-block"
                            aria-label={`Block ${player.name}`}
                            title={`Block ${player.name}`}
                            onClick={() => setBlocking(player)}
                          >
                            <Ban size={16} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
            {(offset > 0 || more) && (
              <div className="discovery-pagination">
                <button
                  className="discovery-secondary"
                  disabled={loading || offset === 0}
                  onClick={() => setOffset((old) => Math.max(0, old - 24))}
                >
                  <ArrowLeft size={15} />
                  Back
                </button>
                <button
                  className="discovery-secondary"
                  disabled={loading || !more}
                  onClick={() => setOffset((old) => old + 24)}
                >
                  More players
                  <ArrowRight size={15} />
                </button>
              </div>
            )}
            <p className="discovery-footnote">
              Offline nudges wait here until they return. They expire after 24
              hours.
            </p>
          </section>
        )}
        {tab === "nudges" && (
          <section
            id="discovery-nudges"
            role="tabpanel"
            aria-labelledby="discovery-nudges-tab"
          >
            {data?.busy && (
              <p className="discovery-help">
                Leave your current room before accepting a new nudge.
              </p>
            )}
            {!data?.requests.length ? (
              <div className="discovery-empty">
                <Hand size={28} />
                <h3>No nudges yet.</h3>
                <p>Find someone in People and ask them for a round.</p>
              </div>
            ) : (
              <>
                <h2 className="discovery-section-heading">For you</h2>
                <ul
                  className="discovery-request-list"
                  aria-label="Received nudges"
                >
                  {data.requests
                    .filter(
                      (request) =>
                        request.direction === "incoming" &&
                        ["pending", "accepted"].includes(request.status),
                    )
                    .map(requestRow)}
                </ul>
                {!data.requests.some(
                  (request) =>
                    request.direction === "incoming" &&
                    ["pending", "accepted"].includes(request.status),
                ) && (
                  <p className="discovery-help">
                    No one’s waiting for your answer.
                  </p>
                )}
                <h2 className="discovery-section-heading">Sent by you</h2>
                <ul className="discovery-request-list" aria-label="Sent nudges">
                  {data.requests
                    .filter((request) => request.direction === "outgoing")
                    .map(requestRow)}
                </ul>
              </>
            )}
          </section>
        )}
        {tab === "blocked" && (
          <section
            id="discovery-blocked"
            role="tabpanel"
            aria-labelledby="discovery-blocked-tab"
          >
            {!data?.blocked.length ? (
              <div className="discovery-empty">
                <Ban size={28} />
                <h3>No blocked players.</h3>
                <p>
                  Blocking removes you from each other’s lists and stops nudges
                  both ways.
                </p>
              </div>
            ) : (
              <ul
                className="discovery-player-list"
                aria-label="Blocked players"
              >
                {data.blocked.map((player) => (
                  <li key={player.id} className="discovery-player">
                    <ProfileAvatar profile={player} size={40} />
                    <div className="discovery-person-copy">
                      <h3>{player.name}</h3>
                      <p>Can’t find or nudge you.</p>
                    </div>
                    <button
                      className="discovery-secondary"
                      disabled={Boolean(pending)}
                      onClick={() =>
                        void act(
                          "unblock",
                          { playerId: player.id },
                          `${player.name} is no longer blocked.`,
                        )
                      }
                    >
                      Unblock
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </Modal>
      <Modal
        open={Boolean(blocking)}
        onOpenChange={(next) => {
          if (!next) setBlocking(null);
        }}
        title={`Block ${blocking?.name ?? "this player"}?`}
        description="This ends any room you share and stops nudges both ways. You can unblock them later."
        className="discovery-block-dialog"
      >
        <div className="discovery-confirm-actions">
          <button
            className="discovery-secondary"
            onClick={() => setBlocking(null)}
          >
            Keep player
          </button>
          <button
            className="discovery-primary"
            disabled={Boolean(pending)}
            onClick={() => {
              if (blocking)
                void act(
                  "block",
                  { playerId: blocking.id },
                  `${blocking.name} is blocked.`,
                ).then((next) => {
                  if (next) setBlocking(null);
                });
            }}
          >
            <Ban size={16} />
            Block player
          </button>
        </div>
      </Modal>
    </>
  );
}
