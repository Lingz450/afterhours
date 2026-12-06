import { useEffect, useState } from "react";
import { games } from "../data/prompts";
import { ProfileAvatar } from "./ProfileSettings";
import { CompanionName } from "./CompanionIdentity";
import type { Member } from "../lib/room-types";
import type { PlayerProfile } from "../lib/profile";
const MOODS: Record<string, { name: string; note: string }> = {
  chill: { name: "Chill", note: "Easy questions. A good place to warm up." },
  bold: {
    name: "Bold",
    note: "For friends who don’t mind a little honesty.",
  },
  afterdark: {
    name: "After dark",
    note: "Direct, adult questions about sex and what you both enjoy.",
  },
};
export function InviteWelcome() {
  const [preview, setPreview] = useState<{
    host: PlayerProfile;
    plan: { mode: string; heat: string; rounds: number };
    table?: {
      players: number;
      capacity: number;
      started: boolean;
      companions?: Member[];
    };
    companions?: Member[];
  } | null>(null);
  // Why the invitation cannot be shown: the link is no good, or we could not ask.
  const [error, setError] = useState<
    "" | "network" | "closed" | "expired" | "full" | "gone"
  >("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const query = new URLSearchParams(location.search),
      roomId = query.get("online"),
      invite = query.get("invite");
    if (!roomId || !invite) return;
    const abort = new AbortController();
    void fetch("/api/invitation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomId, invite }),
      signal: abort.signal,
    })
      .then(async (r) => {
        const data = await r.json().catch(() => null);
        if (!r.ok) {
          // A server that is struggling is not the same as a link that is no good.
          if (r.status >= 500) throw new TypeError("unreachable");
          throw Object.assign(new Error("gone"), { code: data?.code });
        }
        setError("");
        setPreview(data);
      })
      .catch((e) => {
        if (abort.signal.aborted) return;
        setError(
          e instanceof TypeError
            ? "network"
            : e.code === "room_closed"
              ? "closed"
              : e.code === "room_expired"
                ? "expired"
                : e.code === "room_full"
                  ? "full"
                  : "gone",
        );
      });
    return () => abort.abort();
  }, [attempt]);
  if (error === "network")
    return (
      <aside className="invite-welcome" role="status">
        <h2>We couldn’t open this invitation.</h2>
        <p>
          This is usually the connection. Your link is fine, so try again in a
          moment.
        </p>
        <button
          className="account-text-button"
          onClick={() => setAttempt((n) => n + 1)}
        >
          Try again
        </button>
      </aside>
    );
  if (error)
    return (
      <aside className="invite-welcome" role="status">
        <h2>
          {error === "closed"
            ? "This room was closed."
            : error === "expired"
              ? "This invitation has expired."
              : error === "full"
                ? "This table is full."
                : "This seat is unavailable."}
        </h2>
        <p>
          {error === "full"
            ? "Ask your person to make room"
            : "Ask your person for a new invitation"}
          . You can still sign in and create your own table.
        </p>
      </aside>
    );
  if (!preview) return null;
  return (
    <aside className="invite-welcome">
      <ProfileAvatar profile={preview.host} size={56} />
      <div>
        <h2>{preview.host.name} saved you a seat.</h2>
        <p>
          {games.find((g) => g.id === preview.plan.mode)?.name ??
            "Mix of all twelve"}{" "}
          · Mood:{" "}
          <strong>{(MOODS[preview.plan.heat] ?? MOODS.chill).name}</strong> ·{" "}
          {preview.plan.rounds} rounds
        </p>
        <p>{(MOODS[preview.plan.heat] ?? MOODS.chill).note}</p>
        {preview.table && (
          <p>
            {preview.table.players} of {preview.table.capacity} seats taken
            {preview.table.started
              ? ". The game is under way: you’ll watch the card on the table and play from the next one."
              : "."}
          </p>
        )}
        {(preview.companions ?? preview.table?.companions ?? []).map(
          (person) => (
            <p key={person.id}>
              <CompanionName person={{ ...person, isCompanion: true }} /> is an
              AI character at this table.
            </p>
          ),
        )}
        <p>
          Passing any card is always fine. Adults 18+ only. Sign in to join;
          opening this link does not take the seat.
        </p>
      </div>
    </aside>
  );
}
