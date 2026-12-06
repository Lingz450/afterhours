import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  AtSign,
  Check,
  CheckCheck,
  Copy,
  Link2,
  LoaderCircle,
  MessageCircle,
  Mic,
  Pencil,
  Reply,
  Send,
  Square,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";
import "../room-notices.css";
import { AudioNote, VoiceMessage } from "./AudioNote";
import { clockText } from "../lib/audio-time";
import { useVoiceNote } from "../lib/use-voice-note";
import type { RoomConnection } from "../lib/use-room";
import { ProfileAvatar } from "./ProfileSettings";
import {
  CompanionName,
  ParticipantAvatar,
  AICompanionBadge,
} from "./CompanionIdentity";
import { mentionParts, mentionedMembers } from "../lib/chat-text";
import type { ChatMessage } from "../lib/room-types";
import "../chat-updates.css";
import type { ChatIntent } from "./NightTools";

const subscribeScreen = (callback: () => void) => {
  const query = matchMedia("(max-width: 1199px)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
};
const smallScreen = () => matchMedia("(max-width: 1199px)").matches;

function ChatPanel({
  room,
  onClose,
  draft,
  setDraft,
  intent,
}: {
  room: RoomConnection;
  onClose: () => void;
  draft: string;
  setDraft: (draft: string) => void;
  intent?: ChatIntent;
}) {
  const [sending, setSending] = useState(false);
  const [editingName, setEditingName] = useState(!room.name);
  const [name, setName] = useState(room.name);
  const [copied, setCopied] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [replyTo, setReplyTo] = useState(false);
  const [replyMessage, setReplyMessage] = useState<ChatMessage | null>(null);
  const [showMentions, setShowMentions] = useState(false);
  const [notice, setNotice] = useState("");
  const [sendError, setSendError] = useState("");
  const [nearBottom, setNearBottom] = useState(true);
  const thread = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const textarea = input.current;
    if (!textarea) return;
    textarea.style.height = "0px";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 144)}px`;
  }, [draft]);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const voice = useVoiceNote();
  const updateTyping = room.setTyping;
  const reduced = useReducedMotion();
  const link =
    room.inviteUrl ??
    `${location.origin}/?room=${encodeURIComponent(room.roomId)}`;
  const latest = room.messages[room.messages.length - 1]?.id;
  const tableQuestion = room.table?.prompt;
  const appliedIntent = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!intent || appliedIntent.current === intent.key) return;
    appliedIntent.current = intent.key;
    setReplyTo(true);
    if (intent.mode === "voice") void voice.start();
    else input.current?.focus();
  }, [intent, voice]);
  const mentioned = mentionedMembers(draft, room.members, room.clientId);
  const quote = replyMessage
    ? {
        author:
          replyMessage.authorId === room.clientId ? "You" : replyMessage.author,
        isCompanion: replyMessage.authorIsCompanion,
        companionKey: replyMessage.authorCompanionKey,
        text:
          replyMessage.type === "voice"
            ? `Voice note · ${clockText(replyMessage.duration ?? 0)}`
            : replyMessage.text,
      }
    : replyTo && tableQuestion
      ? {
          author: "The card",
          isCompanion: false,
          companionKey: undefined,
          text: tableQuestion.options?.join(" / ") ?? tableQuestion.text,
        }
      : null;
  const clearReply = () => {
    setReplyMessage(null);
    setReplyTo(false);
  };
  const replyPayload = () => ({
    ...(replyMessage
      ? { replyToId: replyMessage.id }
      : replyTo && tableQuestion?.id
        ? { replyToCardId: tableQuestion.id }
        : {}),
    ...(mentioned.length
      ? { mentionIds: mentioned.map((member) => member.id) }
      : {}),
  });
  const tag = (name: string) => {
    const textarea = input.current;
    const position = textarea?.selectionStart ?? draft.length;
    const before = draft.slice(0, position);
    const prefix = before.replace(/@[^\s@]*$/, "");
    const insertion = `${prefix}${prefix && !/\s$/.test(prefix) ? " " : ""}@${name} `;
    setDraft(insertion + draft.slice(position));
    setShowMentions(false);
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(insertion.length, insertion.length);
    });
  };
  const jumpTo = (id: string) => {
    const original = document.getElementById(`chat-message-${id}`);
    if (original) {
      original.scrollIntoView({
        block: "nearest",
        behavior: reduced ? "instant" : "smooth",
      });
      original.focus({ preventScroll: true });
    } else
      setNotice(
        "The original message is no longer in this room’s recent history.",
      );
  };
  useEffect(() => {
    if (thread.current && nearBottom)
      thread.current.scrollTo({
        top: thread.current.scrollHeight,
        behavior: reduced ? "instant" : "smooth",
      });
  }, [latest, nearBottom, reduced, room.typing.length]);
  useEffect(
    () => () => {
      clearTimeout(copyTimer.current);
      updateTyping(false);
    },
    [updateTyping],
  );
  useEffect(() => {
    if (!draft.trim()) {
      updateTyping(false);
      return;
    }
    updateTyping(true);
    const timeout = setTimeout(() => updateTyping(false), 1800);
    return () => clearTimeout(timeout);
  }, [draft, updateTyping]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2600);
    } catch {
      setShowLink(true);
    }
  };
  const send = async () => {
    if (sending || !draft.trim() || room.status !== "connected") return;
    setSending(true);
    setSendError("");
    setNearBottom(true);
    const prefix =
      replyTo && tableQuestion && !tableQuestion.id
        ? `“${tableQuestion.options?.join(" or ") ?? tableQuestion.text}”\n\n`
        : "";
    const ok = await room.send({
      type: "text",
      text: `${prefix}${draft.trim()}`.slice(0, 1000),
      ...replyPayload(),
    });
    setSending(false);
    if (ok) {
      setDraft("");
      clearReply();
      setShowMentions(false);
      room.setTyping(false);
      input.current?.focus();
    } else
      setSendError(
        "That message didn’t send. Your draft is still here—try again.",
      );
  };
  const sendVoice = async () => {
    if (!voice.blob || sending || room.status !== "connected") return;
    setSending(true);
    setSendError("");
    setNearBottom(true);
    try {
      const ok = await room.send({
        type: "voice",
        data: await voice.blob.arrayBuffer(),
        mime: voice.blob.type,
        duration: voice.elapsed,
        ...replyPayload(),
      });
      if (ok) {
        voice.cancel();
        clearReply();
      } else
        setSendError(
          "Your recording is still here. Send it again to retry or resume the upload.",
        );
    } catch {
      setSendError(
        "That voice note didn’t send. Your recording is still here—try again.",
      );
    } finally {
      setSending(false);
    }
  };
  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      room.setName(name);
      setEditingName(false);
    }
  };
  return (
    <div
      className="chat-panel"
      onKeyDown={(e) => {
        if (e.key === "Escape" && voice.status !== "recording") onClose();
      }}
    >
      <div className="chat-panel-header">
        <div className="chat-title-icon">
          <MessageCircle size={19} />
        </div>
        <div>
          <h2>
            The side chat<span>.</span>
          </h2>
          <p>
            <span className={`connection-dot ${room.status}`} />
            {room.status === "connected"
              ? `${room.members.length} at the table${room.members.some((m) => m.isCompanion) ? " · 1 AI companion" : ""}`
              : room.status === "connecting"
                ? "Pulling up a chair…"
                : (room.notice?.title ?? "Waiting for a connection")}
          </p>
        </div>
        <button
          className="icon-button"
          aria-label="Close chat"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>
      <div className="chat-toolbar">
        <div className="chat-member-avatars" aria-label="People in this room">
          {room.members.slice(0, 8).map((person) => (
            <span
              key={person.id}
              title={`${person.name}${person.isCompanion ? " · AI companion" : ""}`}
              className="chat-member-profile"
            >
              <ParticipantAvatar person={person} size={24} />
            </span>
          ))}
        </div>
        {!room.localOnly && (
          <button className="invite-button" onClick={copy}>
            {copied ? <Check size={13} /> : <Link2 size={13} />}
            {copied ? "Link copied" : "Invite your people"}
          </button>
        )}
      </div>
      {showLink && (
        <div className="manual-invite">
          <label htmlFor="invite-url">Copy this room link</label>
          <input
            id="invite-url"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
        </div>
      )}
      {editingName ? (
        <form className="chat-name-form" onSubmit={saveName}>
          <label htmlFor="chat-name">What should we call you?</label>
          <div>
            <input
              id="chat-name"
              value={name}
              maxLength={20}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name or nickname"
            />
            <button
              className="icon-button"
              aria-label="Save chat name"
              type="submit"
              disabled={!name.trim()}
            >
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      ) : (
        <div className="chat-identity">
          <span>
            CHATTING AS <strong>{room.name}</strong>
          </span>
          <button
            aria-label="Change chat name"
            onClick={() => {
              setName(room.name);
              setEditingName(true);
            }}
          >
            <Pencil size={11} />
          </button>
        </div>
      )}
      <div
        className={`chat-thread ${room.messages.length ? "has-messages" : "is-empty"}`}
        ref={thread}
        role="log"
        aria-label="Room messages"
        aria-live="polite"
        aria-relevant="additions"
        onScroll={() => {
          const el = thread.current;
          if (el)
            setNearBottom(
              el.scrollHeight - el.scrollTop - el.clientHeight < 90,
            );
        }}
      >
        {!room.messages.length && (
          <div className="chat-empty">
            <div className="chat-empty-doodle">
              <MessageCircle />
              <Mic />
            </div>
            <h3>
              The best bits happen
              <br />
              between the cards.
            </h3>
            <p>
              Follow up on that answer.
              <br />
              Send a thought. Leave a voice note.
            </p>
            {!room.localOnly && room.members.length < 2 && (
              <button onClick={copy} className="chat-empty-invite">
                <Copy size={13} />
                {copied ? "Invite link copied" : "Bring someone into the room"}
              </button>
            )}
            <span>MESSAGES STAY WITH THIS ROOM</span>
          </div>
        )}
        <AnimatePresence initial={false}>
          {room.messages.map((message) => {
            const own = message.authorId === room.clientId;
            return (
              <motion.article
                key={message.id}
                id={`chat-message-${message.id}`}
                tabIndex={-1}
                className={`chat-message ${own ? "own" : ""} ${message.mentions?.some((mention) => mention.id === room.clientId) ? "mentions-you" : ""}`}
                initial={reduced ? false : { opacity: 0, y: 8, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="message-meta">
                  <span className="message-author">
                    <ProfileAvatar
                      profile={{
                        photo: room.members.find(
                          (member) => member.id === message.authorId,
                        )?.photo,
                        avatar: message.authorAvatar ?? 0,
                        color: message.authorColor ?? 0,
                      }}
                      size={16}
                    />
                    <CompanionName
                      person={{
                        name: message.author,
                        isCompanion:
                          message.authorIsCompanion ||
                          room.members.find((m) => m.id === message.authorId)
                            ?.isCompanion,
                        companionKey: message.authorCompanionKey,
                      }}
                      you={own}
                    />
                  </span>
                  <time dateTime={new Date(message.time).toISOString()}>
                    {new Date(message.time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </time>
                </div>
                <div className="message-bubble">
                  {message.reply && (
                    <button
                      className="message-quote"
                      onClick={() =>
                        message.reply?.type === "card"
                          ? setNotice(
                              `Reply to the card from round ${message.reply.round ?? message.round}.`,
                            )
                          : jumpTo(message.reply!.id)
                      }
                      aria-label={`View quoted ${message.reply.type === "voice" ? "voice note" : message.reply.type === "card" ? "card" : "message"} from ${message.reply.author}${message.reply.isCompanion ? " (AI companion)" : ""}`}
                    >
                      <strong>
                        <CompanionName
                          person={{
                            name: message.reply.author,
                            isCompanion: message.reply.isCompanion,
                            companionKey: message.reply.companionKey,
                          }}
                          you={message.reply.authorId === room.clientId}
                        />
                      </strong>
                      <span>
                        {message.reply.type === "voice"
                          ? `Voice note · ${clockText(message.reply.duration ?? 0)}`
                          : message.reply.text}
                      </span>
                    </button>
                  )}
                  {message.type === "voice" &&
                    Boolean(message.mentions?.length) && (
                      <span className="voice-mentions">
                        {message.mentions!.map((mention) => (
                          <span key={mention.id}>
                            @<CompanionName person={mention} />{" "}
                          </span>
                        ))}
                      </span>
                    )}
                  {message.type === "voice" ? (
                    <VoiceMessage message={message} onRetry={room.reconnect} />
                  ) : (
                    <p>
                      {mentionParts(message.text ?? "", message.mentions).map(
                        (part, index) =>
                          part.mention ? (
                            <mark key={index}>
                              {part.text}
                              {message.mentions?.find(
                                (m) => `@${m.name}` === part.text,
                              )?.isCompanion && <AICompanionBadge compact />}
                            </mark>
                          ) : (
                            part.text
                          ),
                      )}
                    </p>
                  )}
                </div>
                <span className="message-foot">
                  ROUND {message.round}
                  <button
                    className="message-reply"
                    aria-label={`Reply to ${message.type === "voice" ? "voice note" : "message"} from ${own ? "you" : message.author}`}
                    onClick={() => {
                      setReplyMessage(message);
                      setReplyTo(false);
                      input.current?.focus();
                    }}
                  >
                    <Reply size={12} /> Reply
                  </button>
                  {own && <CheckCheck size={12} aria-label="Delivered" />}
                </span>
              </motion.article>
            );
          })}
        </AnimatePresence>
        {room.typing.length > 0 && (
          <div className="typing-indicator">
            <span>
              <i />
              <i />
              <i />
            </span>
            {room.typing.map((p, i) => (
              <span key={p.id}>
                {i > 0 ? ", " : ""}
                <CompanionName person={p} />
              </span>
            ))}{" "}
            {room.typing.length > 1 ? "are" : "is"} writing
          </div>
        )}
      </div>
      {room.notice ? (
        <div
          className="chat-error"
          role="status"
          data-chat-notice={room.notice.id}
        >
          <WifiOff size={14} />
          <span>
            {room.notice.title} {room.notice.detail}
          </span>
          {(room.notice.action?.kind === "reconnect" ||
            room.notice.action?.kind === "rejoin") && (
            <button onClick={room.reconnect}>{room.notice.action.label}</button>
          )}
        </div>
      ) : (
        room.error && (
          <div className="chat-error" role="status">
            <WifiOff size={14} />
            <span>{room.error}</span>
            {room.status !== "connected" && (
              <button onClick={room.reconnect}>Reconnect</button>
            )}
          </div>
        )
      )}
      {voice.error && (
        <div className="chat-error" role="status">
          <Mic size={14} />
          <span>{voice.error}</span>
        </div>
      )}
      {(sendError || notice) && (
        <div className="chat-error" role="status">
          <span>{sendError || notice}</span>
          <button
            aria-label="Dismiss chat notice"
            onClick={() => {
              setSendError("");
              setNotice("");
            }}
          >
            <X size={13} />
          </button>
        </div>
      )}
      <div className="chat-composer-area">
        {quote && (
          <div className="reply-preview message-reply-preview" role="status">
            <span>
              <span>
                Replying to{" "}
                <CompanionName
                  person={{
                    name: quote.author,
                    isCompanion: quote.isCompanion,
                    companionKey: quote.companionKey,
                  }}
                />
              </span>
              {quote.text}
            </span>
            <button
              className="icon-button"
              aria-label="Cancel reply"
              onClick={clearReply}
            >
              <X size={15} />
            </button>
          </div>
        )}
        {voice.status === "recording" ? (
          <div className="recording-composer">
            <span className="recording-dot" />
            <span className="recording-label">
              Recording<span>{clockText(voice.elapsed)} / 1:00</span>
            </span>
            <div className="recording-wave" aria-hidden="true">
              {Array.from({ length: 9 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${i * -0.12}s` }} />
              ))}
            </div>
            <button
              className="icon-button"
              aria-label="Cancel recording"
              onClick={voice.cancel}
            >
              <Trash2 size={17} />
            </button>
            <button
              className="stop-recording"
              aria-label="Stop recording"
              onClick={voice.stop}
            >
              <Square size={13} fill="currentColor" />
            </button>
          </div>
        ) : voice.status === "requesting" ? (
          <div className="recording-request">
            <LoaderCircle size={17} className="spin" />
            <span>Waiting for microphone permission…</span>
            <button className="quiet-button" onClick={voice.cancel}>
              Cancel
            </button>
          </div>
        ) : voice.status === "preview" ? (
          <div className="voice-preview">
            <span className="voice-preview-label">
              A little something, in your own voice.
            </span>
            {voice.url && (
              <AudioNote
                src={voice.url}
                duration={voice.elapsed}
                label="voice note preview"
              />
            )}
            <div>
              <button
                className="quiet-button"
                disabled={sending}
                onClick={voice.cancel}
              >
                <Trash2 size={13} />
                Discard
              </button>
              <button
                className="send-note"
                onClick={() => void sendVoice()}
                disabled={sending || room.status !== "connected"}
              >
                {sending ? (
                  <LoaderCircle size={14} className="spin" />
                ) : (
                  <Send size={14} />
                )}
                {sending
                  ? room.uploadProgress != null
                    ? `Sending ${Math.round(room.uploadProgress * 100)}%`
                    : "Sending voice note…"
                  : "Send voice note"}
              </button>
              {sending && room.cancelUpload && (
                <button className="quiet-button" onClick={room.cancelUpload}>
                  Pause upload
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {showMentions && (
              <div
                className="mention-picker"
                role="group"
                aria-label="Mention a player"
              >
                {room.members
                  .filter((member) => member.id !== room.clientId)
                  .map((member) => (
                    <button key={member.id} onClick={() => tag(member.name)}>
                      <AtSign size={14} />
                      <CompanionName person={member} />
                      <span>Tag player</span>
                    </button>
                  ))}
                {room.members.length < 2 && (
                  <p>Your friend can be tagged after joining.</p>
                )}
                <button
                  className="mention-dismiss"
                  onClick={() => setShowMentions(false)}
                >
                  Close mentions
                </button>
              </div>
            )}
            <div className="chat-composer">
              <textarea
                ref={input}
                rows={1}
                maxLength={800}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setShowMentions(
                    /(?:^|\s)@[^\s@]*$/.test(
                      e.target.value.slice(0, e.target.selectionStart),
                    ),
                  );
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && showMentions) {
                    e.stopPropagation();
                    setShowMentions(false);
                  }
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    void send();
                  }
                }}
                aria-label="Message the room"
                placeholder={
                  room.status === "connected"
                    ? "Something to say?"
                    : "Your draft can wait right here…"
                }
              />
              <button
                className="mention-button"
                aria-label="Mention a player"
                aria-expanded={showMentions}
                onClick={() => setShowMentions((value) => !value)}
                disabled={sending}
              >
                <AtSign size={17} />
              </button>
              <button
                className="record-button"
                disabled={room.status !== "connected" || sending}
                aria-label="Record a voice note"
                title="Record a voice note"
                onClick={() => void voice.start()}
              >
                <Mic size={18} />
              </button>
              <button
                className="send-message"
                aria-label="Send message"
                disabled={
                  sending || !draft.trim() || room.status !== "connected"
                }
                onClick={() => void send()}
              >
                {sending ? (
                  <LoaderCircle className="spin" size={16} />
                ) : (
                  <Send size={17} />
                )}
              </button>
            </div>
            <div className="composer-footnote">
              <span>Voice notes · 60 seconds · up to 10 MB</span>
              {tableQuestion && (
                <button
                  onClick={() => {
                    setReplyMessage(null);
                    setReplyTo(true);
                    input.current?.focus();
                  }}
                >
                  Reply to this card
                  <ArrowRight size={10} />
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function ChatDock({
  room,
  onOpenChange,
  defaultOpen = false,
  intent,
}: {
  room: RoomConnection;
  onOpenChange?: (value: boolean) => void;
  defaultOpen?: boolean;
  intent?: ChatIntent;
}) {
  const [openState, setOpenState] = useState(defaultOpen);
  const [dismissedIntent, setDismissedIntent] = useState<number>();
  const open = openState || Boolean(intent && intent.key !== dismissedIntent);
  const [readCount, setReadCount] = useState(0);
  const [draft, setDraft] = useState("");
  const mobile = useSyncExternalStore(
    subscribeScreen,
    smallScreen,
    () => false,
  );
  const launcher = useRef<HTMLButtonElement>(null);
  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (!next) setDismissedIntent(intent?.key);
    onOpenChange?.(next);
    setReadCount(room.messages.length);
  };
  const unread = Math.max(0, room.messages.length - readCount);
  return (
    <>
      {!open && (
        <motion.button
          ref={launcher}
          className="chat-launcher"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          onClick={() => setOpen(true)}
          aria-label={
            unread
              ? `Open chat, ${unread} unread messages`
              : "Open chat and voice notes"
          }
        >
          <span className="chat-launcher-icon">
            <MessageCircle size={20} />
            {room.status === "connected" && <i />}
          </span>
          <span>Chat & voice</span>
          {unread > 0 ? <b>{unread}</b> : <Mic size={14} />}
        </motion.button>
      )}
      {mobile ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent
            className="chat-mobile"
            showCloseButton={false}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              launcher.current?.focus();
            }}
          >
            <DialogTitle className="sr-only">The side chat</DialogTitle>
            <DialogDescription className="sr-only">
              Chat with people in this game room and record voice notes.
            </DialogDescription>
            <ChatPanel
              room={room}
              onClose={() => setOpen(false)}
              draft={draft}
              setDraft={setDraft}
              intent={intent}
            />
          </DialogContent>
        </Dialog>
      ) : (
        <AnimatePresence>
          {open && (
            <motion.aside
              className="chat-dock"
              aria-label="The side chat"
              initial={{ opacity: 0, x: 25, scale: 0.985 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 16, scale: 0.99 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            >
              <ChatPanel
                room={room}
                onClose={() => setOpen(false)}
                draft={draft}
                setDraft={setDraft}
                intent={intent}
              />
            </motion.aside>
          )}
        </AnimatePresence>
      )}
    </>
  );
}
