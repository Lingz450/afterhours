import { useEffect, useState } from "react";
import { games } from "../data/prompts";
import { ProfileAvatar } from "./ProfileSettings";
import type { PlayerProfile } from "../lib/profile";
export function InviteWelcome() {
  const [preview, setPreview] = useState<{
    host: PlayerProfile;
    plan: { mode: string; heat: string; rounds: number };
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
            "Mix of all seven"}{" "}
          ·{" "}
          {preview.plan.heat === "afterdark"
            ? "After dark"
            : preview.plan.heat === "bold"
              ? "Bold"
              : "Chill"}{" "}
          · {preview.plan.rounds} rounds
        </p>
        <p>
          Passing any card is always fine. Adults 18+ only. Sign in to join;
          opening this link does not take the seat.
        </p>
      </div>
    </aside>
  );
}
