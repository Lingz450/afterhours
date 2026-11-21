import { test, expect } from "@playwright/test";
import { readFileSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
const path =
  process.env.AFTERHOURS_ONLINE_FIXTURES ?? ".env.online-fixtures.local";
const users: { email: string; password: string }[] = existsSync(path)
  ? JSON.parse(readFileSync(path, "utf8"))
  : [];
const base = process.env.AFTERHOURS_TEST_URL ?? "http://127.0.0.1:5173";

test("room replies, real mentions, and a resumable 5 MB voice note preserve privacy and bytes", async ({
  browser,
}) => {
  test.skip(
    users.length < 2,
    "Private development account fixtures are not configured",
  );
  // The 5 MB round-trip uses many serialized requests against the remote
  // development database; allow for network variance without retrying writes.
  test.setTimeout(240000);
  const contexts = await Promise.all(
    [0, 1].map(() => browser.newContext({ baseURL: base })),
  );
  const rooms: string[] = [];
  const tokens: string[] = [];
  const post = async (i: number, body: unknown, status = 200) => {
    const response = await contexts[i].request.post("/api/online/room", {
      data: body,
      headers: { Authorization: `Bearer ${tokens[i]}`, Origin: base },
    });
    expect(response.status()).toBe(status);
    return response;
  };
  try {
    for (let i = 0; i < 2; i++) {
      expect(
        (
          await contexts[i].request.post("/api/auth/sign-in/email", {
            data: users[i],
            headers: { Origin: base },
          })
        ).ok(),
      ).toBe(true);
      tokens[i] = (
        await (await contexts[i].request.get("/api/auth/token")).json()
      ).token;
    }
    const created = await (
      await post(0, {
        action: "create",
        input: { mode: "truth", heat: "bold", deep: false, rounds: 8 },
      })
    ).json();
    const roomId = created.room.id;
    rooms.push(roomId);
    const guest = await (
      await post(1, { roomId, action: "join", invite: created.invite })
    ).json();
    const first = await (
      await post(0, {
        roomId,
        action: "send",
        input: {
          id: randomUUID(),
          type: "text",
          text: "Abeg, give me the full gist.",
          mentionIds: [guest.room.you],
        },
      })
    ).json();
    expect(first.message.mentions).toEqual([
      {
        id: guest.room.you,
        name: guest.room.members.find(
          (m: { id: string }) => m.id === guest.room.you,
        ).name,
      },
    ]);
    const reply = await (
      await post(1, {
        roomId,
        action: "send",
        input: {
          id: randomUUID(),
          type: "text",
          text: "No wahala.",
          replyToId: first.message.id,
          reply: { author: "Invented", text: "Forged" },
        },
      })
    ).json();
    expect(reply.message.reply).toMatchObject({
      id: first.message.id,
      authorId: created.room.you,
      text: "Abeg, give me the full gist.",
    });
    expect(reply.message.reply.author).not.toBe("Invented");
    await post(
      0,
      {
        roomId,
        action: "send",
        input: {
          id: randomUUID(),
          type: "text",
          text: "Invalid tag",
          mentionIds: [randomUUID()],
        },
      },
      400,
    );
    const other = await (
      await post(0, {
        action: "create",
        input: { mode: "truth", heat: "bold", deep: false, rounds: 8 },
      })
    ).json();
    rooms.push(other.room.id);
    await post(
      0,
      {
        roomId: other.room.id,
        action: "send",
        input: {
          id: randomUUID(),
          type: "text",
          text: "Wrong room",
          replyToId: first.message.id,
        },
      },
      404,
    );
    const id = randomUUID(),
      mime = 'audio/mp4; codecs="mp4a.40.2"',
      duration = 59;
    const data = Buffer.alloc(5 * 1024 * 1024 + 123, 71),
      partBytes = 512 * 1024;
    await post(
      0,
      {
        roomId,
        action: "upload-start",
        input: {
          id: randomUUID(),
          mime,
          duration,
          bytes: 10 * 1024 * 1024 + 1,
        },
      },
      400,
    );
    const startInput = { id, mime, duration, bytes: data.length };
    const upload = await (
      await post(0, { roomId, action: "upload-start", input: startInput })
    ).json();
    const part = (index: number) => ({
      uploadId: upload.uploadId,
      part: index,
      data: data
        .subarray(index * partBytes, (index + 1) * partBytes)
        .toString("base64"),
    });
    await post(1, { roomId, action: "upload-chunk", input: part(0) }, 404);
    await post(
      0,
      { roomId, action: "upload-chunk", input: { ...part(0), data: "AA==" } },
      400,
    );
    await post(0, { roomId, action: "upload-chunk", input: part(0) });
    await post(0, { roomId, action: "upload-chunk", input: part(0) });
    const resumed = await (
      await post(0, { roomId, action: "upload-start", input: startInput })
    ).json();
    expect(resumed.uploadId).toBe(upload.uploadId);
    expect(resumed.uploadedParts).toEqual([0]);
    const final = {
      id,
      type: "voice",
      uploadId: upload.uploadId,
      mime,
      duration,
      replyToId: reply.message.id,
    };
    await post(0, { roomId, action: "send", input: final }, 409);
    for (let index = 1; index < Math.ceil(data.length / partBytes); index++)
      await post(0, { roomId, action: "upload-chunk", input: part(index) });
    const sent = await (
      await post(0, { roomId, action: "send", input: final })
    ).json();
    expect(sent.message.bytes).toBe(data.length);
    expect(sent.message.mime).toBe("audio/mp4;codecs=mp4a.40.2");
    expect(
      (await (await post(0, { roomId, action: "send", input: final })).json())
        .message.id,
    ).toBe(sent.message.id);
    const completed = await (
      await post(0, { roomId, action: "upload-start", input: startInput })
    ).json();
    expect(completed.complete).toBe(true);
    await post(0, { roomId, action: "upload-chunk", input: part(0) }, 404);
    await post(
      1,
      { roomId, action: "audio", input: { id: sent.message.id } },
      413,
    );
    const parts: Buffer[] = [];
    for (let offset = 0; offset < data.length; offset += partBytes)
      parts.push(
        await (
          await post(1, {
            roomId,
            action: "audio",
            input: { id: sent.message.id, offset },
          })
        ).body(),
      );
    expect(Buffer.concat(parts).equals(data)).toBe(true);
    const state = await (await post(1, { roomId, action: "poll" })).json();
    expect(
      state.room.messages.find((m: { id: string }) => m.id === sent.message.id)
        .reply,
    ).toMatchObject({ id: reply.message.id, authorId: guest.room.you });
  } finally {
    for (const roomId of rooms)
      if (tokens[0])
        await contexts[0].request.post("/api/online/room", {
          data: { roomId, action: "leave" },
          headers: { Authorization: `Bearer ${tokens[0]}`, Origin: base },
        });
    await Promise.all(contexts.map((context) => context.close()));
  }
});
