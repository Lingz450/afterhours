import { useState } from "react";

export function ContactSupport() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <h1>Contact TrustCode.</h1>
      <p>
        Need a hand with Afterhours? Reach our team for account or technical
        help.
      </p>
      <address className="contact-details">
        <div>
          <span>Email</span>
          <a href="mailto:hello@trustcodesystem.tech">
            hello@trustcodesystem.tech
          </a>
        </div>
        <div>
          <span>Phone</span>
          <a href="tel:+2349134062773">+234 913 406 2773</a>
        </div>
        <div>
          <span>WhatsApp</span>
          <a
            href="https://wa.me/2349134062773"
            target="_blank"
            rel="noreferrer"
          >
            Chat with TrustCode
          </a>
        </div>
        <div>
          <span>Website</span>
          <a
            href="https://trustcodesystem.tech/"
            target="_blank"
            rel="noreferrer"
          >
            trustcodesystem.tech
          </a>
        </div>
      </address>
      <p className="contact-company">
        Operated by TRUSTCODE SYSTEM LIMITED · RC 9713661
        <br />
        Lagos, Nigeria
      </p>
      {done ? (
        <p role="status" className="contact-result">
          Your message is saved for the TrustCode support team. We can reply to
          the email you provided.
        </p>
      ) : (
        <form
          className="contact-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pending) return;
            setPending(true);
            setError("");
            try {
              const response = await fetch("/api/contact", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, message }),
              });
              const data = await response.json();
              if (!response.ok)
                throw new Error(data.error || "Please try again later.");
              setDone(true);
              setMessage("");
            } catch {
              setError(
                "We couldn’t send your message. Please try again, or email hello@trustcodesystem.tech.",
              );
            } finally {
              setPending(false);
            }
          }}
        >
          <h2>Send us a message</h2>
          <label htmlFor="contact-email">Your email</label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={254}
            required
          />
          <label htmlFor="contact-message">Your message</label>
          <textarea
            id="contact-message"
            name="message"
            rows={6}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-describedby="contact-privacy"
            required
          />
          <p id="contact-privacy">
            Messages go to TrustCode support and are saved in the app for up to
            30 days. Please leave out passwords, verification codes, financial
            details and other people’s private conversations. This is not an
            emergency service.
          </p>
          <button type="submit" disabled={pending}>
            {pending ? "Sending…" : "Send message"}
          </button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </>
  );
}
