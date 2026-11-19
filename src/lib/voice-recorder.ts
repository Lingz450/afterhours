// Prefer AAC/MP4 where supported, while keeping Opus fallbacks. Some browsers
// report support but reject bitrate options, so retry construction without them.
export function createVoiceRecorder(stream: MediaStream): MediaRecorder {
  const types = [
    "audio/mp4;codecs=mp4a.40.2",
    "audio/webm;codecs=opus",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/webm",
  ];
  for (const mimeType of types) {
    if (
      typeof MediaRecorder.isTypeSupported === "function" &&
      !MediaRecorder.isTypeSupported(mimeType)
    )
      continue;
    try {
      return new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 48000 });
    } catch {
      try {
        return new MediaRecorder(stream, { mimeType });
      } catch {
        /* Try the next actual browser-supported format. */
      }
    }
  }
  return new MediaRecorder(stream);
}
