/* oxlint-disable react/set-state-in-effect -- Voice-note URLs are browser resources created and revoked by the effect. */
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { ChatMessage } from "../lib/room-types";
import { clockText } from "../lib/audio-time";

export function AudioNote({
  src,
  duration,
  label,
}: {
  src: string;
  duration: number;
  label: string;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [error, setError] = useState(false);
  const [length, setLength] = useState(duration);
  const play = async () => {
    if (!audio.current) return;
    if (playing) audio.current.pause();
    else
      try {
        setError(false);
        if (audio.current.ended) audio.current.currentTime = 0;
        await audio.current.play();
      } catch {
        setError(true);
      }
  };
  return (
    <div className="audio-note">
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setTime(0);
        }}
        onTimeUpdate={() => setTime(audio.current?.currentTime ?? 0)}
        onLoadedMetadata={() => {
          if (audio.current && Number.isFinite(audio.current.duration))
            setLength(audio.current.duration);
        }}
        onError={() => setError(true)}
      />
      <button
        className="audio-play"
        aria-label={`${playing ? "Pause" : "Play"} ${label}`}
        onClick={play}
      >
        {playing ? (
          <Pause size={16} fill="currentColor" />
        ) : (
          <Play size={16} fill="currentColor" />
        )}
      </button>
      <div className="audio-seek">
        <div className="audio-bars" aria-hidden="true">
          {[
            0.35, 0.6, 0.9, 0.5, 0.75, 0.42, 1, 0.7, 0.9, 0.45, 0.6, 0.85, 0.38,
            0.7, 0.5, 0.95, 0.65, 0.35, 0.55, 0.8,
          ].map((h, i) => (
            <i
              key={i}
              style={{
                height: `${h * 23}px`,
                opacity: i / 20 <= time / Math.max(length, 0.1) ? 1 : 0.36,
              }}
            />
          ))}
        </div>
        <input
          type="range"
          aria-label={`Seek ${label}`}
          min={0}
          max={length || 1}
          step={0.1}
          value={Math.min(time, length)}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (audio.current) {
              try {
                audio.current.currentTime = next;
                setTime(next);
              } catch {
                setError(true);
              }
            }
          }}
        />
      </div>
      <span className="audio-time">{clockText(playing ? time : length)}</span>
      {error && (
        <span className="audio-error" role="status">
          This browser couldn’t play the note.
        </span>
      )}
    </div>
  );
}

export function VoiceMessage({
  message,
  onRetry,
}: {
  message: ChatMessage;
  onRetry?: () => void;
}) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!message.data) return;
    const url = URL.createObjectURL(
      new Blob([message.data], { type: message.mime }),
    );
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [message.data, message.mime]);
  return src ? (
    <AudioNote
      src={src}
      duration={message.duration ?? 0}
      label={`voice note from ${message.author}`}
    />
  ) : message.audioError ? (
    <span className="voice-download-error" role="status">
      Couldn’t load this voice note.
      <button onClick={onRetry}>Retry voice note</button>
    </span>
  ) : (
    <span className="field-hint">Loading voice note…</span>
  );
}
