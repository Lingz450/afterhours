import { useEffect, useState } from "react";
import { games } from "../data/prompts";
import { ProfileAvatar } from "./ProfileSettings";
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
    table?: { players: number; capacity: number; started: boolean };
  } | null>(null);
  const [error, setError] = useState("");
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
        const data = await r.json();
        if (!r.ok) throw new Error(data.error);
        setPreview(data);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, []);
  if (error)
    return (
      <aside className="invite-welcome" role="status">
        <h2>This seat is unavailable.</h2>
        <p>
          Ask your person for a new invitation. You can still sign in and create
          your own table.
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
          · Mood: <strong>{(MOODS[preview.plan.heat] ?? MOODS.chill).name}</strong>{" "}
          · {preview.plan.rounds} rounds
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
        <p>
          Passing any card is always fine. Adults 18+ only. Sign in to join;
          opening this link does not take the seat.
        </p>
      </div>
    </aside>
  );
}
