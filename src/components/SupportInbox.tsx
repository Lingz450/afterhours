import { useEffect, useState } from "react";
import { onlineRequest } from "../lib/account";
interface SupportMessage {
  id: string;
  email: string;
  message: string;
  created_at: string;
  resolved_at: string | null;
}
export function SupportInbox() {
  const [messages, setMessages] = useState<SupportMessage[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    void onlineRequest("/api/online/support")
      .then((d) => setMessages(d.messages))
      .catch((e) => setError(e.message));
  }, []);
  return (
    <section>
      <h3>Private support inbox</h3>
      <p>
        Messages expire after 30 days. Reply through your email client only when
        you are ready; the app never sends a reply automatically.
      </p>
      {error && <p role="alert">{error}</p>}
      {!messages.length && <p>No support messages in this window.</p>}
      {messages.map((m) => (
        <article className="review-report" key={m.id}>
          <h4>{m.email}</h4>
          <p>
            {new Date(m.created_at).toLocaleString()} ·{" "}
            {m.resolved_at ? "Reviewed" : "Needs attention"}
          </p>
          <p>{m.message}</p>
          {!m.resolved_at && (
            <button
              onClick={() =>
                void onlineRequest("/api/online/support", { id: m.id })
                  .then(() =>
                    setMessages((old) =>
                      old.map((row) =>
                        row.id === m.id
                          ? { ...row, resolved_at: new Date().toISOString() }
                          : row,
                      ),
                    ),
                  )
                  .catch((e) => setError(e.message))
              }
            >
              Mark reviewed
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
