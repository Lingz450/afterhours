/* oxlint-disable react/set-state-in-effect -- MediaRecorder and object URLs are external resources with effect-bound cleanup. */
import { useEffect, useRef, useState } from "react";
import { createVoiceRecorder } from "./voice-recorder";

export function useVoiceNote(maxSeconds = 60) {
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
      maxSeconds,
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
      const recorder = createVoiceRecorder(media);
      const chunks: Blob[] = [];
      let failed = false;
      recording.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onerror = () => {
        failed = true;
        media.getTracks().forEach((track) => track.stop());
        if (current === generation.current) {
          clearTimers();
          setError("The microphone stopped responding. Please try again.");
          setStatus("idle");
          recording.current = null;
        }
      };
      recorder.onstop = () => {
        media.getTracks().forEach((track) => track.stop());
        if (current !== generation.current) return;
        recording.current = null;
        if (stream.current === media) stream.current = null;
        clearTimers();
        if (failed) return;
        // Mobile interruptions can stop the recorder without the Stop button.
        const seconds =
          duration.current ||
          Math.min(maxSeconds, (performance.now() - started.current) / 1000);
        const audio = new Blob(chunks, {
          type:
            chunks.find((chunk) => chunk.type)?.type ||
            recorder.mimeType ||
            "audio/webm",
        });
        if (!audio.size || seconds < 0.2) {
          setStatus("idle");
          setError("That was a little quick. Try a slightly longer note.");
          return;
        }
        if (audio.size > 10 * 1024 * 1024) {
          setStatus("idle");
          setError("Voice notes can be up to 10 MB. Try a shorter recording.");
          return;
        }
        setBlob(audio);
        setElapsed(seconds);
        setStatus("preview");
      };
      started.current = performance.now();
      duration.current = 0;
      try {
        recorder.start(250);
      } catch {
        recorder.start();
      }
      setStatus("recording");
      setElapsed(0);
      interval.current = setInterval(
        () =>
          setElapsed(
            Math.min(maxSeconds, (performance.now() - started.current) / 1000),
          ),
        150,
      );
      timeout.current = setTimeout(stop, maxSeconds * 1000);
    } catch (err) {
      clearTimers();
      recording.current = null;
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
