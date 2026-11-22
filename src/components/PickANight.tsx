import { useState } from "react";
import { onlineRequest } from "../lib/account";
import { downloadCalendar } from "../lib/calendar";
import type { NightPlan } from "../lib/night-types";
export function PickANight({
  player,
  plan,
  onDone,
  emailAvailable = false,
}: {
  player: { id: string; name: string };
  plan: NightPlan;
  onDone: () => void;
  emailAvailable?: boolean;
}) {
  const [date, setDate] = useState(""),
    [title, setTitle] = useState(`Game night with ${player.name}`),
    [reminder, setReminder] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className="account-form schedule-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        setPending(true);
        setError("");
        const startsAt = new Date(date).toISOString();
        void onlineRequest("/api/online/community", {
          action: "schedule",
          playerId: player.id,
          startsAt,
          title,
          plan,
          reminder,
        })
          .then((data) => {
            const created = data.scheduled.find(
              (n: { title: string; startsAt: string }) =>
                n.title === title && n.startsAt === startsAt,
            );
            if (created) downloadCalendar(created);
            onDone();
          })
          .catch((e) => setError(e.message))
          .finally(() => setPending(false));
      }}
    >
      <h3>Pick a night with {player.name}</h3>
      <label>
        Day and time
        <input
          type="datetime-local"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />
      </label>
      <p>
        Times use your device’s time zone. Your person will see their local
        time.
      </p>
      <label>
        Calendar title
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={100}
          required
        />
      </label>
      <p>
        Your calendar contains a neutral title and a plain site link, never your
        invitation or answers.
      </p>
      <label className="account-check">
        <input
          type="checkbox"
          checked={reminder}
          disabled={!emailAvailable}
          onChange={(e) => setReminder(e.target.checked)}
        />
        <span>
          {emailAvailable
            ? "Email me a generic reminder an hour before. Off by default."
            : "Email reminders are off. Calendar downloads work independently; email alerts must be available and enabled in Play preferences first."}
        </span>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="online-primary" disabled={pending || !date}>
        {pending ? "Saving…" : "Propose night and add to calendar"}
      </button>
    </form>
  );
}
