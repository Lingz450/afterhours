import { useEffect, useState } from "react";
import type { OnlineState, OnlineAnswer } from "../lib/use-online-room";
import { useVoiceNote } from "../lib/use-voice-note";
import { ProfileAvatar } from "./ProfileSettings";
import { CompanionName, ParticipantAvatar } from "./CompanionIdentity";
function PrivateAudio({ answer }: { answer: OnlineAnswer }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!answer.audio) return;
    const bytes = Uint8Array.from(atob(answer.audio), (v) => v.charCodeAt(0)),
      next = URL.createObjectURL(new Blob([bytes], { type: answer.mime }));
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize a revocable browser audio URL with the received binary note.
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [answer.audio, answer.mime]);
  return (
    <audio
      src={url}
      controls
      preload="metadata"
      aria-label="Last call voice note"
    />
  );
}
export function LastCall({
  state,
  action,
  pending,
}: {
  state: OnlineState;
  action: (name: string, input?: unknown) => Promise<boolean>;
  pending: boolean;
}) {
  const [text, setText] = useState(""),
    [error, setError] = useState("");
  const voice = useVoiceNote(30);
  const revealed = state.phase === "reveal";
  // Who is playing this round; someone who joined during it watches.
  const players = state.players ?? state.members.map((m) => m.id);
  const watching = !players.includes(state.you);
  const crowd = players.length > 2;
  const answer = async (a: OnlineAnswer) => {
    const ok = await action("lastcall-answer", {
      round: state.round,
      answer: a,
    });
    if (ok) voice.cancel();
  };
  const sendVoice = async () => {
    if (!voice.blob) return;
    setError("");
    if (voice.blob.size > 1048576) {
      setError("Try a shorter note. Last call keeps voice notes under 1 MB.");
      return;
    }
    const data = new Uint8Array(await voice.blob.arrayBuffer());
    let binary = "";
    for (let i = 0; i < data.length; i += 8192)
      binary += String.fromCharCode(...data.subarray(i, i + 8192));
    await answer({
      type: "voice",
      audio: btoa(binary),
      mime: voice.blob.type,
      duration: voice.elapsed,
    });
  };
  return (
    <section className="last-call-card" aria-labelledby="last-call-heading">
      <header className="last-call-heading">
        <div
          className="last-call-people"
          role="group"
          aria-label="Sharing this Last call"
        >
          {state.members
            .filter((m) => players.includes(m.id))
            .map((m) => (
              <span
                key={m.id}
                title={`${m.name}${m.isCompanion ? " · AI companion" : ""}`}
              >
                <ParticipantAvatar person={m} size={42} />
                <span className="sr-only">{m.name}</span>
              </span>
            ))}
        </div>
        <span className="eyebrow">Last call · at your own pace</span>
        <h1 id="last-call-heading">
          {state.prompt?.text?.replace(
            "A moment from tonight you would revisit.",
            "A moment worth revisiting.",
          )}
        </h1>
        <p>
          Write, record, or pass.{" "}
          {crowd ? "Everyone’s answers" : "Both answers"} reveal together.
        </p>
      </header>
      {revealed ? (
        <div className="last-call-reveal" aria-live="polite">
          {state.choices.map((c) => {
            const player = state.members.find((m) => m.id === c.id);
            return (
              <article key={c.id}>
                <ProfileAvatar
                  profile={{
                    photo: player?.photo,
                    avatar: player?.avatar ?? 0,
                    color: player?.color ?? 0,
                  }}
                  size={40}
                />
                <h2>
                  <CompanionName person={player} />
                </h2>
                {c.answer.type === "voice" ? (
                  <PrivateAudio answer={c.answer} />
                ) : (
                  <p>
                    {c.answer.type === "pass"
                      ? "Kept this one private."
                      : c.answer.text || "A quiet moment."}
                  </p>
                )}
              </article>
            );
          })}
          {state.you === state.hostId ? (
            <button
              className="online-primary"
              disabled={pending}
              onClick={() => void action("next", { round: state.round })}
            >
              Close the night
            </button>
          ) : (
            <p>Your host will close the night.</p>
          )}
        </div>
      ) : watching ? (
        <p role="status">
          You joined during this round, so you’ll watch this one.
        </p>
      ) : state.yourAnswer ? (
        <p role="status">
          {crowd
            ? `Your Last call is locked. ${state.responded.length} of ${players.length} are in.`
            : "Your Last call is locked. Waiting for your person."}
        </p>
      ) : (
        <div className="last-call-composer">
          <label htmlFor="last-call-text">
            Your thought · {text.length}/140
          </label>
          <textarea
            id="last-call-text"
            maxLength={140}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={pending}
            placeholder="One small thing to remember…"
          />
          {voice.status === "recording" ? (
            <>
              <p role="status">
                Recording · {Math.floor(voice.elapsed)} / 30 seconds
              </p>
              <button className="online-primary" onClick={voice.stop}>
                Stop recording
              </button>
              <button className="account-text-button" onClick={voice.cancel}>
                Discard
              </button>
            </>
          ) : voice.status === "preview" ? (
            <>
              <audio
                src={voice.url}
                controls
                aria-label="Preview your Last call note"
              />
              <button
                className="online-primary"
                disabled={pending}
                onClick={() => void sendVoice()}
              >
                Send private voice note
              </button>
              <button className="account-text-button" onClick={voice.cancel}>
                Discard recording
              </button>
            </>
          ) : (
            <>
              <button
                className="online-primary"
                disabled={pending || !text.trim()}
                onClick={() => void answer({ type: "done", text })}
              >
                Lock my thought
              </button>
              <button
                className="account-text-button"
                disabled={pending || voice.status === "requesting"}
                onClick={() => void voice.start()}
              >
                Record instead · up to 30 seconds
              </button>
            </>
          )}
          <button
            className="account-text-button"
            disabled={pending}
            onClick={() => void answer({ type: "pass" })}
          >
            Pass Last call
          </button>
          {(error || voice.error) && <p role="alert">{error || voice.error}</p>}
        </div>
      )}
    </section>
  );
}
