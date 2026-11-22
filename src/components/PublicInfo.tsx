import { useState } from "react";
const pages = {
  safety: {
    title: "Safety & privacy",
    sections: [
      [
        "Your pace, always",
        "Afterhours is for adults 18 and older. Age is self-confirmed; email verification proves mailbox access, not identity or age. Every card and closing reflection can be passed without a penalty. Leave any table whenever you want.",
      ],
      [
        "Who can find you",
        "Your profile appears in Find players only after you choose it. You can withdraw visibility, limit your photo to people you have played with, and set a mood ceiling. Your account email is never shown to players. Only mutual Regulars can send you optional email alerts.",
      ],
      [
        "What is private",
        "Answers stay hidden from the other players until the relevant reveal. Text and voice in room chat are shared immediately with everyone in the room. Messages are not end-to-end encrypted and screenshots cannot be prevented. Ask before sharing anything outside the room.",
      ],
      [
        "Blocking and reporting",
        "Block someone from a profile, nudge, or table to stop new contact and close shared rooms. Report harassment, spam, inappropriate photos, or suspected underage use to the owner’s private queue. You choose whether to attach recent text-message evidence; audio is not attached. Suspected underage profiles are held for review.",
      ],
      [
        "What is kept",
        "Rooms expire after four hours or about 30 minutes without activity. Each room holds up to 120 messages and 16 MB of audio. Last call notes expire with the room. Daily cards and their conversation expire after 48 hours. Expired data is physically removed by daily cleanup. Regulars and pair-based used-card history remain until removed or your account is deleted. Recent private connection choices expire after seven days.",
      ],
      [
        "Measurement and retention",
        "Vercel measures anonymous visits with private URL details removed. First-party game milestones contain no answers, chat, audio, card identities, emails, invitation secrets, or profile details. Account-to-cohort links last 30 days; raw milestones last up to 90 days, then only counts remain. Reports retain consented evidence for up to 90 days. Support messages last up to 30 days; daily keyed spam-control hashes are kept with those messages. Hosting and email providers process necessary connection and delivery information under their own policies.",
      ],
      [
        "Your controls",
        "Your people → Play preferences lets you change preferences, download your own available data, and request permanent account deletion with the account provider’s confirmation. Deletion removes the app profile, connections, used-card history, and shared temporary rooms. Previously submitted safety evidence may remain during its review period without the deleted profile link. Use Contact if you cannot sign in.",
      ],
    ],
  },
  terms: {
    title: "House rules & terms",
    sections: [
      [
        "Adults only",
        "Use Afterhours only if you are at least 18. Do not misrepresent your age or impersonate another person.",
      ],
      [
        "Respect the person across the table",
        "No harassment, threats, spam, non-consensual sexual content, explicit profile photos, or pressure to answer, record, or accept an invitation. A pass is final. Never use a dare to demand contact, purchases, public posts, or private photographs.",
      ],
      [
        "Keep stories in the room",
        "Do not publish or reuse another person’s words, photographs, or recordings without their agreement. Only upload material you are entitled to use.",
      ],
      [
        "Play and availability",
        "Afterhours provides conversation games, not relationship advice or a compatibility diagnosis. Access can be interrupted and temporary rooms expire. Do not use it as permanent storage for important messages. There are currently no in-app purchases or paid subscriptions.",
      ],
      [
        "Safety reviews",
        "The operator may hold or restrict app access while reviewing safety concerns. Contact the owner through the Help and Contact page if you believe a restriction is mistaken.",
      ],
      [
        "Changes and questions",
        "These rules describe the current service and controls as of 21 November 2026. Material changes to data handling should be explained before new collection begins. Contact the owner with questions.",
      ],
    ],
  },
  help: {
    title: "A seat at the table",
    sections: [
      [
        "Bring your people",
        "Choose Invite someone. First Deal is eight Chill rounds with Go deeper off; it opens on Would You Rather, samples the game collection, and closes with Last call. You can also choose a specific deck and make your own night. Copy the invitation. Two people is the minimum and up to eight can play. Everyone signs in and joins their own seat, in the lounge or while a game is running. Someone who joins mid-game watches the current card and plays from the next. Both Sides is for exactly two, and a mix leaves it out when three or more play.",
      ],
      [
        "Meet a player",
        "Choose Find a player. Only real verified adult profiles that chose visibility appear. A light means someone has chosen to be available while they remain online and free. A nudge always shows the proposed game, mood, depth, and rounds; the other person can accept or decline.",
      ],
      [
        "During the night",
        "Choose privately and wait for the reveal. Pass freely. Use chat or voice, reply to the card, or ask for a story after a reveal. Anyone can lower the mood; going further requires everyone playing. Only the host has the manual Next control, but everyone can mark Ready.",
      ],
      [
        "Make another night",
        "At the end, “Play again sometime?” is private unless both say yes. Mutual Regulars appear in Your people. Deal again sends a normal nudge; Pick a night proposes a time and a neutral calendar event. Play another 8 opens a new table only after two yeses. These are for two players; at a bigger table the host carries on in the same room with Play again.",
      ],
      [
        "Codes, microphone and connection",
        "Check Spam if a code does not arrive, and wait before requesting another. Microphone recording needs browser permission and HTTPS. Text is always available. If the connection drops, use Reconnect; the server keeps the authorized room state until expiry.",
      ],
      [
        "Something went wrong?",
        "Use Report for player safety, or Contact for account and technical help. Never include passwords, email codes, payment details, or private recordings in a support message.",
      ],
    ],
  },
};
export function PublicInfo({ page }: { page: string }) {
  const [email, setEmail] = useState(""),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState("");
  const unsubscribe = page === "unsubscribe";
  const content = pages[page as keyof typeof pages];
  return (
    <main className="public-info" id="main">
      <a className="wordmark" href="/">
        afterhours.
      </a>
      {content ? (
        <>
          <h1>{content.title}</h1>
          {content.sections.map(([title, text]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
            </section>
          ))}
          <a href="/?page=contact">Contact the owner</a>
        </>
      ) : unsubscribe ? (
        <>
          <h1>Email alerts, your choice.</h1>
          <p>
            Stop optional nudge, daily-card and reminder emails. Sign-in and
            password-recovery emails are separate.
          </p>
          {done ? (
            <p role="status">Optional alerts are switched off.</p>
          ) : (
            <button
              className="online-primary"
              disabled={pending}
              onClick={() => {
                setPending(true);
                void fetch("/api/notifications/unsubscribe", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    token: new URLSearchParams(location.search).get("token"),
                  }),
                })
                  .then(async (r) => {
                    if (!r.ok)
                      throw new Error(
                        "This link is unavailable. Manage alerts in Your people instead.",
                      );
                    setDone(true);
                  })
                  .catch((e) => setError(e.message))
                  .finally(() => setPending(false));
              }}
            >
              Stop optional emails
            </button>
          )}
        </>
      ) : (
        <>
          <h1>Contact the owner.</h1>
          <p>
            For account or technical help. This is a private support queue, not
            an emergency service. Do not send passwords, verification codes,
            financial details, or someone else’s private conversation.
          </p>
          {done ? (
            <p role="status">
              Your message is in the owner’s private queue. They can reply to
              the email you provided.
            </p>
          ) : (
            <form
              className="account-form"
              onSubmit={(e) => {
                e.preventDefault();
                setPending(true);
                setError("");
                void fetch("/api/contact", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email, message }),
                })
                  .then(async (r) => {
                    const data = await r.json();
                    if (!r.ok) throw new Error(data.error);
                    setDone(true);
                  })
                  .catch((e) => setError(e.message))
                  .finally(() => setPending(false));
              }}
            >
              <label>
                Your email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                  required
                />
              </label>
              <label>
                Your message
                <textarea
                  rows={6}
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </label>
              <p>
                We keep this message for up to 30 days. Submitting it asks the
                owner to respond about this issue.
              </p>
              <button className="online-primary" disabled={pending}>
                {pending ? "Sending…" : "Send to private support queue"}
              </button>
            </form>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <nav aria-label="Information pages">
        <a href="/?page=safety">Safety & privacy</a>
        <a href="/?page=terms">House rules & terms</a>
        <a href="/?page=help">Help</a>
        <a href="/?page=contact">Contact</a>
      </nav>
    </main>
  );
}
