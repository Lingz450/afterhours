import { useEffect, useRef, useState } from "react";
import SlingButton from "./reactbits/SlingButton";
import {
  renderShareCard,
  shareCardImage,
  type ShareCardSpec,
} from "../lib/share-card";
import "../share-card.css";

export function ShareCard({ spec }: { spec: ShareCardSpec | null }) {
  const [status, setStatus] = useState("");
  const prepared = useRef<{ key: string; blob: Blob } | null>(null);
  const key = spec
    ? JSON.stringify([spec.game, spec.heat, spec.text, spec.options])
    : "";

  // Draw the picture while the card is on screen, so sharing is instant and
  // the phone still treats the tap as the cause of the share sheet.
  useEffect(() => {
    setStatus("");
    prepared.current = null;
    if (!spec) return;
    let live = true;
    renderShareCard(spec)
      .then((blob) => {
        if (live) prepared.current = { key, blob };
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // `key` captures every field of `spec` that changes the picture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!spec) return null;
  const send = async () => {
    setStatus("Making your card…");
    try {
      const ready = prepared.current?.key === key ? prepared.current.blob : null;
      const outcome = await shareCardImage(spec, ready);
      setStatus(
        outcome === "shared"
          ? "Shared."
          : outcome === "saved"
            ? "Saved to your device. Share it from there."
            : "",
      );
    } catch {
      setStatus("That didn’t work. Try again.");
    }
  };

  return (
    <section className="share-card" aria-label="Share this card">
      <div className="share-card-copy">
        <strong>Share this card</strong>
        <span>
          Only the card goes out, as a picture. No names, answers or chat.
        </span>
        <span className="share-card-hint">
          Pull back and let go, or press Enter.
        </span>
      </div>
      <SlingButton
        onSend={() => void send()}
        ariaLabel="Share this card as an image"
        size={52}
        padColor="#e6b99a"
        iconColor="#2a1d16"
        accentColor="#e6b99a"
        wellColor="#2a2522"
        bandColor="#7a6657"
      />
      <p className="share-card-status" role="status" aria-live="polite">
        {status}
      </p>
    </section>
  );
}
