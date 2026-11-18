/* oxlint-disable react/set-state-in-effect -- MediaRecorder and object URLs are external resources with effect-bound cleanup. */
import { useEffect, useRef, useState } from "react";

export function useVoiceNote() {
  const [status, setStatus] = useState<
    "idle" | "requesting" | "recording" | "preview"
  >("idle");
  const [elapsed, setElapsed] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const recording = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const generation = useRef(0);
  const started = useRef(0);
  const duration = useRef(0);
  const interval = useRef<ReturnType<typeof setInterval> | undefined>(
    undefined,
  );
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stopTracks = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  };
  const clearTimers = () => {
    clearInterval(interval.current);
    clearTimeout(timeout.current);
  };
  const stop = () => {
    clearTimers();
    duration.current = Math.min(
      60,
      (performance.now() - started.current) / 1000,
    );
    if (recording.current?.state === "recording") recording.current.stop();
  };
  const cancel = () => {
    generation.current++;
    clearTimers();
    if (recording.current?.state === "recording") recording.current.stop();
    stopTracks();
    recording.current = null;
    setStatus("idle");
    setElapsed(0);
    setBlob(null);
    setError("");
  };
  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError(
        "Voice notes need a supported browser on localhost or HTTPS. You can still type here.",
      );
      return;
    }
    const current = ++generation.current;
    setError("");
    setStatus("requesting");
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      if (current !== generation.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      const mime = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
        "audio/webm",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(media, {
        ...(mime ? { mimeType: mime } : {}),
        audioBitsPerSecond: 48000,
      });
      const chunks: BlobPart[] = [];
      recording.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        media.getTracks().forEach((track) => track.stop());
        if (current === generation.current) {
          clearTimers();
          setError("The microphone stopped responding. Please try again.");
          setStatus("idle");
        }
      };
      recorder.onstop = () => {
        media.getTracks().forEach((track) => track.stop());
        if (current !== generation.current) return;
        if (stream.current === media) stream.current = null;
        clearTimers();
        const audio = new Blob(chunks, {
          type: recorder.mimeType || mime || "audio/webm",
        });
        if (!audio.size || duration.current < 0.2) {
          setStatus("idle");
          setError("That was a little quick. Try a slightly longer note.");
          return;
        }
        if (audio.size > 2 * 1024 * 1024) {
          setStatus("idle");
          setError("That note is too large. Try a shorter one.");
          return;
        }
        setBlob(audio);
        setElapsed(duration.current);
        setStatus("preview");
      };
      started.current = performance.now();
      duration.current = 0;
      recorder.start(250);
      setStatus("recording");
      setElapsed(0);
      interval.current = setInterval(
        () =>
          setElapsed(
            Math.min(60, (performance.now() - started.current) / 1000),
          ),
        150,
      );
      timeout.current = setTimeout(stop, 60000);
    } catch (err) {
      stopTracks();
      if (current !== generation.current) return;
      const name = err instanceof DOMException ? err.name : "";
      setError(
        name === "NotAllowedError"
          ? "Microphone permission is off. Allow it in your browser, or keep chatting by text."
          : name === "NotFoundError"
            ? "No microphone found. Connect one, then try again."
            : "We could not open your microphone. Text messages still work.",
      );
      setStatus("idle");
    }
  };
  useEffect(() => {
    if (!blob) {
      setUrl("");
      return;
    }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  useEffect(
    () => () => {
      generation.current++;
      clearInterval(interval.current);
      clearTimeout(timeout.current);
      if (recording.current?.state === "recording") recording.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );
  return { status, elapsed, blob, url, error, start, stop, cancel };
}
