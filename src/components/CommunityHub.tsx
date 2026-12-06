import { useEffect, useState } from "react";
import { CompanionName } from "./CompanionIdentity";
import { CompanionHub } from "./CompanionHub";
import { CompanionUsage } from "./CompanionUsage";
import { companionAction } from "../lib/companions";
import { Modal } from "./Modal";
import { ProfileAvatar } from "./ProfileSettings";
import { onlineRequest } from "../lib/account";
import { games } from "../data/prompts";
import type { PlayerProfile } from "../lib/profile";
import type {
  NightPlan,
  NightRecap,
  PlayPreferences,
} from "../lib/night-types";
import { DailyCard } from "./DailyCard";
import { PickANight } from "./PickANight";
import { SafetyReport } from "./SafetyReport";
import { downloadCalendar } from "../lib/calendar";
import { DeleteAccount } from "./DeleteAccount";
import { SupportInbox } from "./SupportInbox";
import { ThemedSelect } from "./ThemedSelect";
type Person = PlayerProfile & { id: string };
interface Regular {
  player: Person;
  plan: NightPlan;
  recap: NightRecap;
  lastPlayedAt: string;
  dailyEnabled: boolean;
  dailyTogether: boolean;
}
interface Planned {
  id: string;
  peerName: string;
  peerIsCompanion?: boolean;
  isCompanion?: boolean;
  companionKey?: string;
  incoming: boolean;
  startsAt: string;
  title: string;
  plan: NightPlan;
  status: string;
  roomId: string | null;
  reminder: boolean;
}
interface CommunityData {
  discoverable?: boolean;
  preferences: PlayPreferences;
  discoveryChosen: boolean;
  reviewer: boolean;
  mailConfigured: boolean;
  regulars: Regular[];
  scheduled: Planned[];
  nights: {
    id: string;
    peerId: string;
    plan: NightPlan;
    recap: NightRecap;
    finishedAt: string;
    yourChoice: boolean | null;
  }[];
}
export function CommunityHub({
  open,
  onClose,
  onEnter,
  onFind,
  onCompanions,
}: {
  open: boolean;
  onClose: () => void;
  onEnter: (id: string) => void;
  onFind: () => void;
  onCompanions?: () => void;
}) {
  const [data, setData] = useState<CommunityData | null>(null),
    [tab, setTab] = useState("people"),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false),
    [daily, setDaily] = useState<Person | null>(null),
    [schedule, setSchedule] = useState<Regular | null>(null),
    [report, setReport] = useState<Person | null>(null);
  const [companionsOpen, setCompanionsOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const refresh = () =>
    onlineRequest("/api/online/community").then((d) => setData(d));
  useEffect(() => {
    if (!open) return;
    let alive = true;
    const poll = () =>
      void onlineRequest("/api/online/community")
        .then((d) => {
          if (alive) {
            setData(d);
            setNow(Date.now());
          }
        })
        .catch((e) => {
          if (alive) setError(e.message);
        });
    poll();
    const timer = setInterval(poll, 20000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [open]);
  const act = async (body: object) => {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const next = await onlineRequest("/api/online/community", body);
      if (next.roomId) {
        onClose();
        onEnter(next.roomId);
      } else setData(next);
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Try again.");
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      <Modal
        open={open}
        onOpenChange={(v) => {
          if (!v) onClose();
        }}
        title="Your people."
        className="community-dialog"
        description="Good company, another night. Connections are mutual; removing one is quiet."
      >
        <div
          className="shelf-tabs"
          role="group"
          aria-label="Your people sections"
        >
          {[
            "people",
            "plans",
            "companions",
            "preferences",
            ...(data?.reviewer
              ? ["review", "support", "metrics", "ai-usage"]
              : []),
          ].map((t) => (
            <button
              key={t}
              aria-pressed={tab === t}
              onClick={() => {
                setTab(t);
                setDaily(null);
                setSchedule(null);
              }}
            >
              {t === "people"
                ? "Regulars"
                : t === "companions"
                  ? "AI companions"
                  : t === "ai-usage"
                    ? "AI usage"
                    : t === "plans"
                      ? "Planned nights"
                      : t === "preferences"
                        ? "Play preferences"
                        : t === "review"
                          ? "Safety review"
                          : t === "support"
                            ? "Support inbox"
                            : "Owner metrics"}
            </button>
          ))}
        </div>
        {error && (
          <p className="online-error" role="alert">
            {error}
          </p>
        )}
        {!data ? (
          <p role="status">Opening your people…</p>
        ) : tab === "people" ? (
          <>
            {daily ? (
              <>
                <button
                  className="account-text-button"
                  onClick={() => setDaily(null)}
                >
                  Back to your people
                </button>
                <DailyCard player={daily} />
              </>
            ) : schedule ? (
              <>
                <button
                  className="account-text-button"
                  onClick={() => setSchedule(null)}
                >
                  Back to your people
                </button>
                <PickANight
                  player={schedule.player}
                  plan={schedule.plan}
                  emailAvailable={
                    data.mailConfigured && data.preferences.emailAlerts
                  }
                  onDone={() => {
                    setSchedule(null);
                    void refresh();
                  }}
                />
              </>
            ) : (
              <>
                <div className="regulars-list">
                  {!data.regulars.length && (
                    <div className="shelf-empty">
                      <h3>A good night can become another.</h3>
                      <p>
                        After a game, choose “Play again sometime?” If you both
                        say yes, you’ll see each other here. A lone choice stays
                        private.
                      </p>
                      <button
                        className="online-primary"
                        onClick={() => {
                          onClose();
                          onFind();
                        }}
                      >
                        Find a player
                      </button>
                    </div>
                  )}
                  {data.regulars.map((r) => (
                    <article className="regular-person" key={r.player.id}>
                      <header>
                        <ProfileAvatar profile={r.player} size={48} />
                        <div>
                          <h3>
                            <CompanionName person={r.player} />
                          </h3>
                          {r.player.isCompanion && (
                            <span className="companion-small">
                              Your companion
                            </span>
                          )}
                          <p>{r.player.bio}</p>
                        </div>
                      </header>
                      <p>
                        Last night ·{" "}
                        {new Date(r.lastPlayedAt).toLocaleDateString()} ·{" "}
                        {games.find((g) => g.id === r.plan.mode)?.name ?? "Mix"}{" "}
                        · {r.plan.rounds} rounds
                      </p>
                      <p>
                        {r.recap.rounds ?? 0} completed rounds ·{" "}
                        {r.recap.games?.length ?? 0} games tried
                      </p>
                      <div className="regular-actions">
                        <button
                          disabled={pending}
                          onClick={() => {
                            setPending(true);
                            void (
                              r.player.isCompanion
                                ? companionAction("create", {
                                    companionKey: r.player.companionKey,
                                    config: { ...r.plan, edition: 3 },
                                  })
                                : onlineRequest("/api/online/discovery", {
                                    action: "nudge",
                                    playerId: r.player.id,
                                    config: { ...r.plan, edition: 3 },
                                  })
                            )
                              .then((next) => {
                                onClose();
                                if (r.player.isCompanion) onEnter(next.room.id);
                                else onFind();
                              })
                              .catch((e) => setError(e.message))
                              .finally(() => setPending(false));
                          }}
                        >
                          Deal again
                        </button>
                        <button onClick={() => setSchedule(r)}>
                          Pick a night
                        </button>
                        <button onClick={() => setReport(r.player)}>
                          Report
                        </button>
                        <button
                          disabled={pending}
                          onClick={() => {
                            if (
                              window.confirm(
                                "Quietly remove this Regular? This also ends shared daily cards and planned nights.",
                              )
                            )
                              void act({
                                action: "remove-regular",
                                playerId: r.player.id,
                              });
                          }}
                        >
                          Remove quietly
                        </button>
                      </div>
                      <label className="account-check">
                        <input
                          type="checkbox"
                          checked={r.dailyEnabled}
                          disabled={pending}
                          onChange={(e) =>
                            void act({
                              action: "daily-opt",
                              playerId: r.player.id,
                              enabled: e.target.checked,
                            })
                          }
                        />
                        <span>
                          {r.player.isCompanion
                            ? "Tonight’s card · one private question a day with your AI companion."
                            : "Tonight’s card · one private question a day, only when both switch it on."}
                        </span>
                      </label>
                      {r.dailyTogether && (
                        <button
                          className="online-primary"
                          onClick={() => setDaily(r.player)}
                        >
                          Open Tonight’s card
                        </button>
                      )}
                    </article>
                  ))}
                </div>
                {data.nights.filter(
                  (n) => !data.regulars.some((r) => r.player.id === n.peerId),
                ).length > 0 && (
                  <section className="recent-nights">
                    <h3>Recent nights</h3>
                    <p>
                      You can privately choose to stay connected for seven days
                      after a night ends.
                    </p>
                    {data.nights
                      .filter(
                        (n) =>
                          !data.regulars.some((r) => r.player.id === n.peerId),
                      )
                      .map((n) => (
                        <article key={n.id}>
                          <p>
                            {new Date(n.finishedAt).toLocaleDateString()} ·{" "}
                            {n.recap.rounds ?? 0} completed rounds
                          </p>
                          <button
                            disabled={pending || n.yourChoice === true}
                            onClick={() =>
                              void act({
                                action: "regular-choice",
                                nightId: n.id,
                                yes: true,
                              })
                            }
                          >
                            {n.yourChoice === true
                              ? "Your choice is saved"
                              : "Play again sometime?"}
                          </button>
                          <button
                            disabled={pending || n.yourChoice === false}
                            onClick={() =>
                              void act({
                                action: "regular-choice",
                                nightId: n.id,
                                yes: false,
                              })
                            }
                          >
                            Not tonight
                          </button>
                        </article>
                      ))}
                  </section>
                )}
              </>
            )}
          </>
        ) : tab === "plans" ? (
          <section className="planned-list">
            {!data.scheduled.length && (
              <p>
                No nights planned yet. Choose Pick a night on a Regular’s card.
              </p>
            )}
            {data.scheduled.map((n) => (
              <article key={n.id}>
                <h3>{n.title}</h3>
                <p>
                  {new Date(n.startsAt).toLocaleString()} · with{" "}
                  <CompanionName
                    person={{
                      name: n.peerName,
                      isCompanion: n.isCompanion || n.peerIsCompanion,
                      companionKey: n.companionKey,
                    }}
                  />
                </p>
                <p>
                  {n.status === "pending"
                    ? n.incoming
                      ? "Wants to plan a game with you"
                      : "Waiting for your person to agree"
                    : n.status}
                </p>
                {n.status === "pending" && n.incoming && (
                  <>
                    <button
                      disabled={pending}
                      onClick={() =>
                        void act({ action: "schedule-accept", id: n.id })
                      }
                    >
                      Accept night
                    </button>
                    <button
                      disabled={pending}
                      onClick={() =>
                        void act({ action: "schedule-decline", id: n.id })
                      }
                    >
                      Not this night
                    </button>
                  </>
                )}
                {n.status === "accepted" && (
                  <>
                    <button onClick={() => downloadCalendar(n)}>
                      Add to calendar
                    </button>
                    <button
                      disabled={pending || new Date(n.startsAt).getTime() > now}
                      onClick={() =>
                        void act({ action: "schedule-open", id: n.id })
                      }
                    >
                      Open agreed table
                    </button>
                    <label>
                      <input
                        type="checkbox"
                        checked={n.reminder}
                        disabled={
                          pending ||
                          !data.mailConfigured ||
                          !data.preferences.emailAlerts
                        }
                        onChange={(e) =>
                          void act({
                            action: "schedule-reminder",
                            id: n.id,
                            enabled: e.target.checked,
                          })
                        }
                      />
                      Generic email reminder an hour before
                    </label>
                  </>
                )}
                {["pending", "accepted"].includes(n.status) && (
                  <button
                    disabled={pending}
                    onClick={() =>
                      void act({ action: "schedule-cancel", id: n.id })
                    }
                  >
                    Cancel plan
                  </button>
                )}
              </article>
            ))}
          </section>
        ) : tab === "companions" ? (
          <section>
            <h2>AI companions</h2>
            <p>
              Fictional characters, clearly labelled. Pick a familiar face, play
              again, or review the memories you have allowed.
            </p>
            <button
              className="online-primary"
              onClick={() => setCompanionsOpen(true)}
            >
              Your companions &amp; memory
            </button>
          </section>
        ) : tab === "ai-usage" ? (
          <CompanionUsage />
        ) : tab === "preferences" ? (
          <PlaySettings
            initial={data.preferences}
            initialFindable={data.discoverable ?? false}
            pending={pending}
            mailConfigured={data.mailConfigured}
            onSave={(p, discoverable) =>
              act({ action: "preferences", preferences: p, discoverable }).then(
                Boolean,
              )
            }
          />
        ) : tab === "support" ? (
          <SupportInbox />
        ) : tab === "review" ? (
          <OwnerReview />
        ) : (
          <OwnerMetrics />
        )}
      </Modal>
      <CompanionHub
        open={companionsOpen}
        onClose={() => setCompanionsOpen(false)}
        onPick={() => {
          setCompanionsOpen(false);
          onClose();
          onCompanions?.();
        }}
        onEnter={(id) => {
          onClose();
          onEnter(id);
        }}
      />
      {report && (
        <SafetyReport player={report} onClose={() => setReport(null)} />
      )}
    </>
  );
}
function PlaySettings({
  initial,
  initialFindable,
  pending,
  mailConfigured,
  onSave,
}: {
  initial: PlayPreferences;
  initialFindable: boolean;
  pending: boolean;
  mailConfigured: boolean;
  onSave: (p: PlayPreferences, findable: boolean) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(initial),
    [languages, setLanguages] = useState(initial.languages.join(", ")),
    [saved, setSaved] = useState(false);
  const [findable, setFindable] = useState(initialFindable);
  return (
    <>
      <form
        className="account-form"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(false);
          void onSave(
            {
              ...draft,
              languages: languages
                .split(",")
                .map((l) => l.trim())
                .filter(Boolean),
            },
            findable,
          ).then(setSaved);
        }}
      >
        <label className="account-check">
          <input
            type="checkbox"
            checked={findable}
            onChange={(e) => setFindable(e.target.checked)}
          />
          <span>
            Let other verified players find me and send nudges. Switching this
            off removes me from discovery and cancels incoming pending nudges.
          </span>
        </label>
        <div className="themed-field">
          <span>With someone new, I keep it…</span>
          <ThemedSelect
            label="With someone new, I keep it"
            value={draft.ceiling}
            onChange={(ceiling) =>
              setDraft({
                ...draft,
                ceiling: ceiling as PlayPreferences["ceiling"],
              })
            }
            options={[
              { value: "chill", label: "Chill" },
              { value: "bold", label: "Bold" },
              { value: "afterdark", label: "After dark" },
            ]}
          />
        </div>
        <p>Your ceiling also protects any proposed move to After dark.</p>
        <div className="themed-field">
          <span>Show my photo to</span>
          <ThemedSelect
            label="Show my photo to"
            value={draft.photoVisibility}
            onChange={(photoVisibility) =>
              setDraft({
                ...draft,
                photoVisibility:
                  photoVisibility as PlayPreferences["photoVisibility"],
              })
            }
            options={[
              {
                value: "everyone",
                label: "Eligible players who can see my profile",
              },
              { value: "played", label: "People I have played with" },
            ]}
          />
        </div>
        <fieldset>
          <legend>Favourite games · optional</legend>
          {games.map((g) => (
            <label className="account-check" key={g.id}>
              <input
                type="checkbox"
                checked={draft.games.includes(g.id)}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    games: e.target.checked
                      ? [...draft.games, g.id]
                      : draft.games.filter((id) => id !== g.id),
                  })
                }
              />
              {g.name}
            </label>
          ))}
        </fieldset>
        <label>
          Languages you chat in · up to five, separated by commas
          <input
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
            maxLength={150}
            placeholder="English, Yoruba"
          />
        </label>
        <label className="account-check">
          <input
            type="checkbox"
            checked={draft.emailAlerts}
            disabled={!mailConfigured}
            onChange={(e) =>
              setDraft({ ...draft, emailAlerts: e.target.checked })
            }
          />
          <span>
            Generic email alerts from Regulars only. No names, moods, or
            questions in the email. At most one per pair per day; unsubscribe at
            any time.
          </span>
        </label>
        {!mailConfigured && (
          <p>
            Email alerts are not enabled on this server yet. In-app nudges keep
            working.
          </p>
        )}
        <button className="online-primary" disabled={pending}>
          Save play preferences
        </button>
        {saved && !pending && (
          <p role="status">
            Your save has been submitted. Any error appears above.
          </p>
        )}
        <button
          className="account-text-button"
          type="button"
          onClick={() =>
            void onlineRequest("/api/online/export").then((data) => {
              const url = URL.createObjectURL(
                new Blob([JSON.stringify(data.export, null, 2)], {
                  type: "application/json",
                }),
              );
              const link = document.createElement("a");
              link.href = url;
              link.download = "my-afterhours-data.json";
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            })
          }
        >
          Download my data
        </button>
      </form>
      <DeleteAccount />
    </>
  );
}
interface ReportRow {
  id: string;
  reason: string;
  note: string;
  evidence: { author: string; type: string; text: string; time: number }[];
  status: string;
  target_name: string;
  created_at: string;
}
export function ReviewConsole() {
  const [access, setAccess] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    void onlineRequest("/api/online/review-access")
      .then((d) => setAccess(d.allowed === true))
      .catch((e) => setError(e.message));
  }, []);
  return (
    <main className="online-shell">
      <a href="/?online">Back to Afterhours</a>
      <h1>Safety review</h1>
      {error ? (
        <p role="alert">{error}</p>
      ) : access ? (
        <OwnerReview />
      ) : (
        <p role="status">Checking review access…</p>
      )}
    </main>
  );
}
function OwnerReview() {
  const [reports, setReports] = useState<ReportRow[]>([]),
    [error, setError] = useState("");
  const [companionFeedback, setCompanionFeedback] = useState<
    {
      id: string;
      companionKey: string;
      companionName: string;
      reason: string;
      note: string;
      evidence: {
        author: string;
        text: string;
        isCompanion?: boolean;
        authorIsCompanion?: boolean;
      }[];
      status: string;
      createdAt: string;
    }[]
  >([]);
  const [reviewingCompanion, setReviewingCompanion] = useState("");
  const load = () =>
    onlineRequest("/api/online/review")
      .then((d) => {
        setReports(d.reports);
        setCompanionFeedback(d.companionFeedback ?? []);
      })
      .catch((e) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);
  return (
    <section>
      <h3>Private safety queue</h3>
      <p>
        Review context carefully. Restrict prevents app access; dismiss releases
        an underage hold only when no other open underage report remains.
      </p>
      {error && <p role="alert">{error}</p>}
      {!reports.length && <p>No reports in the current review window.</p>}
      {reports.map((r) => (
        <article className="review-report" key={r.id}>
          <h4>
            {r.reason} · {r.target_name ?? "Deleted profile"}
          </h4>
          <p>
            {new Date(r.created_at).toLocaleString()} · {r.status}
          </p>
          <p>{r.note}</p>
          {r.evidence.length > 0 && (
            <details>
              <summary>Consented message evidence</summary>
              {r.evidence.map((m, i) => (
                <p key={i}>
                  <strong>{m.author}:</strong> {m.text}
                </p>
              ))}
            </details>
          )}
          {r.status === "open" && (
            <>
              <button
                onClick={() => {
                  if (window.confirm("Restrict this profile from Afterhours?"))
                    void onlineRequest("/api/online/review", {
                      id: r.id,
                      action: "restrict",
                    })
                      .then(load)
                      .catch((e) => setError(e.message));
                }}
              >
                Restrict profile
              </button>
              <button
                onClick={() =>
                  void onlineRequest("/api/online/review", {
                    id: r.id,
                    action: "dismiss",
                  })
                    .then(load)
                    .catch((e) => setError(e.message))
                }
              >
                Dismiss report
              </button>
            </>
          )}
        </article>
      ))}
      <section
        className="companion-feedback"
        aria-labelledby="companion-feedback-heading"
      >
        <h3 id="companion-feedback-heading">AI companion feedback</h3>
        <p>
          Review the AI’s response separately from player reports. Resolving
          feedback records the review; it does not restrict a human account or
          the shared character.
        </p>
        {!companionFeedback.length && (
          <p>No companion feedback in this review window.</p>
        )}
        {companionFeedback.map((r) => (
          <article className="review-report" key={r.id}>
            <h4>
              <CompanionName
                person={{
                  name: r.companionName,
                  isCompanion: true,
                  companionKey: r.companionKey,
                }}
              />{" "}
              · {r.reason}
            </h4>
            <p>
              {new Date(r.createdAt).toLocaleString()} · {r.status}
            </p>
            {r.note && <p>{r.note}</p>}
            {Boolean(r.evidence?.length) && (
              <details>
                <summary>Consented message evidence</summary>
                {r.evidence.map((m, i) => (
                  <p key={i}>
                    <strong>
                      <CompanionName
                        person={{
                          name: m.author,
                          isCompanion: m.isCompanion || m.authorIsCompanion,
                        }}
                      />
                      :
                    </strong>{" "}
                    {m.text}
                  </p>
                ))}
              </details>
            )}
            {r.status === "open" && (
              <div className="companion-inline-actions">
                {(["resolve", "dismiss"] as const).map((action) => (
                  <button
                    className="account-text-button"
                    key={action}
                    disabled={Boolean(reviewingCompanion)}
                    onClick={() => {
                      setReviewingCompanion(r.id);
                      setError("");
                      void onlineRequest("/api/online/review", {
                        kind: "companion",
                        id: r.id,
                        action,
                      })
                        .then(load)
                        .catch((e) => setError(e.message))
                        .finally(() => setReviewingCompanion(""));
                    }}
                  >
                    {action === "resolve"
                      ? "Resolve AI feedback"
                      : "Dismiss AI feedback"}
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}
      </section>
    </section>
  );
}
interface MetricsData {
  outcomes?: { event: string; value: string; count: number }[];
  routes?: {
    via: string;
    mature: number;
    activated_one: number;
    activated_three: number;
  }[];
  counts: { event: string; count: number }[];
  activation: {
    mature: number;
    activated_one: number;
    activated_three: number;
  };
  returns: { mature: number; returned: number };
  notes: string;
}
function OwnerMetrics() {
  const [data, setData] = useState<MetricsData | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    void onlineRequest("/api/online/metrics")
      .then((d) => setData(d.metrics))
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section>
      <h3>First play and return play</h3>
      {error && <p role="alert">{error}</p>}
      {data ? (
        <>
          <p>{data.notes}</p>
          {!!data.outcomes?.length && (
            <table>
              <caption>
                Nudge outcomes and optional night ratings · 30 days
              </caption>
              <thead>
                <tr>
                  <th>Outcome</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {data.outcomes.map((r) => (
                  <tr key={r.event + r.value}>
                    <td>
                      {r.event.replaceAll("_", " ")} · {r.value}
                    </td>
                    <td>{r.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <dl className="owner-counts">
            <dt>Mature onboarding cohort</dt>
            <dd>{data.activation.mature}</dd>
            <dt>Completed at least one round in first seven days</dt>
            <dd>{data.activation.activated_one}</dd>
            <dt>Completed at least three rounds in first seven days</dt>
            <dd>{data.activation.activated_three}</dd>
            <dt>Mature activated cohort for 14-day return</dt>
            <dd>{data.returns.mature}</dd>
            <dt>Returned after 24 hours in a different night</dt>
            <dd>{data.returns.returned}</dd>
          </dl>
          {!!data.routes?.length && (
            <table>
              <caption>
                Seven-day activation by entry route · mature cohorts only
              </caption>
              <thead>
                <tr>
                  <th>Route</th>
                  <th>People</th>
                  <th>1+ round</th>
                  <th>3+ rounds</th>
                </tr>
              </thead>
              <tbody>
                {data.routes.map((r) => (
                  <tr key={r.via}>
                    <th>{r.via}</th>
                    <td>{r.mature}</td>
                    <td>{r.activated_one}</td>
                    <td>{r.activated_three}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <table>
            <caption>Last 30 days · content-free milestones</caption>
            <thead>
              <tr>
                <th>Milestone</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {data.counts.map((c) => (
                <tr key={c.event}>
                  <td>{c.event.replaceAll("_", " ")}</td>
                  <td>{c.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Visitor totals remain in Vercel Analytics. These are game
            milestones, not browser page views.
          </p>
        </>
      ) : (
        !error && <p>Loading owner metrics…</p>
      )}
    </section>
  );
}
