import { test, expect } from "@playwright/test";
import {
  normalizeAudioMime,
  messageMentions,
  messageQuote,
} from "../server/chat-metadata.mjs";
import { mentionedMembers, mentionParts } from "../src/lib/chat-text";
import { createVoiceRecorder } from "../src/lib/voice-recorder";

test("recorder retries supported AAC without optional bitrate settings", () => {
  const original = globalThis.MediaRecorder;
  const attempts: MediaRecorderOptions[] = [];
  class Recorder {
    static isTypeSupported(type: string) {
      return type.startsWith("audio/mp4");
    }
    mimeType: string;
    constructor(_stream: MediaStream, options: MediaRecorderOptions = {}) {
      attempts.push(options);
      if (options.audioBitsPerSecond) throw new Error("Bitrate not supported");
      this.mimeType = options.mimeType ?? "audio/mp4";
    }
  }
  Object.defineProperty(globalThis, "MediaRecorder", {
    value: Recorder,
    writable: true,
    configurable: true,
  });
  try {
    const recorder = createVoiceRecorder({} as MediaStream);
    expect(recorder.mimeType).toBe("audio/mp4;codecs=mp4a.40.2");
    expect(attempts).toHaveLength(2);
    expect(attempts[1].audioBitsPerSecond).toBeUndefined();
  } finally {
    Object.defineProperty(globalThis, "MediaRecorder", {
      value: original,
      writable: true,
      configurable: true,
    });
  }
});

test("voice formats accept browser codec parameters without accepting arbitrary media", () => {
  expect(normalizeAudioMime('audio/mp4; codecs="mp4a.40.2"')).toBe(
    "audio/mp4;codecs=mp4a.40.2",
  );
  expect(normalizeAudioMime("audio/webm; codecs=opus")).toBe(
    "audio/webm;codecs=opus",
  );
  expect(normalizeAudioMime("AUDIO/OGG;codecs=opus")).toBe(
    "audio/ogg;codecs=opus",
  );
  for (const value of [
    "video/mp4",
    "text/html",
    "audio/mp4;codecs=unknown",
    "audio/webm;codecs=h264",
    null,
  ])
    expect(normalizeAudioMime(value)).toBeNull();
});
test("mentions use room account identities and handle spaced or punctuated names", () => {
  const members = [
    { id: "a", name: "Ada + T" },
    { id: "b", name: "Tòbí" },
  ];
  expect(messageMentions(["b", "b"], members)).toEqual([
    { id: "b", name: "Tòbí" },
  ]);
  expect(
    mentionedMembers(
      "@Mina",
      [
        { id: "a", name: "Mina" },
        { id: "b", name: "Mina" },
      ],
      "a",
    ).map((m) => m.id),
  ).toEqual(["b"]);
  expect(() => messageMentions(["invented-user"], members)).toThrow();
  expect(
    mentionedMembers("Hi @Ada + T, and @Tòbí!", members).map((m) => m.id),
  ).toEqual(["a", "b"]);
  expect(mentionedMembers("email@Tòbí.com and @TòbíLater", members)).toEqual(
    [],
  );
  expect(
    mentionParts("Hi @Tòbí!", members)
      .filter((part) => part.mention)
      .map((part) => part.text),
  ).toEqual(["@Tòbí"]);
});
test("reply previews retain canonical authorship without copying nested quotes or audio bytes", () => {
  const parent = {
    id: "id",
    authorId: "a",
    author: "Ada",
    type: "voice",
    duration: 3.2,
    data: "private",
    reply: { text: "nested" },
  };
  expect(messageQuote(parent)).toEqual({
    id: "id",
    authorId: "a",
    author: "Ada",
    type: "voice",
    duration: 3.2,
    text: "Voice note",
  });
  expect(
    messageQuote({ ...parent, type: "text", text: "x".repeat(500) }).text,
  ).toHaveLength(180);
});
