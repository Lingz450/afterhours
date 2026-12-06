import { useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { avatarColors, type PlayerProfile } from "../lib/profile";
import { prepareProfilePhoto } from "../lib/profile-photo";
import { Modal } from "./Modal";

export function ProfileAvatar({
  profile,
  size = 34,
  className = "",
}: {
  profile: Pick<PlayerProfile, "avatar" | "color" | "photo">;
  size?: number;
  className?: string;
}) {
  const variant = profile.avatar ?? 0;
  const color = avatarColors[profile.color] ?? avatarColors[0];
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  if (
    profile.photo?.startsWith("data:image/jpeg;base64,") &&
    profile.photo !== failedPhoto
  )
    return (
      <img
        className={`profile-avatar profile-photo ${className}`}
        src={profile.photo}
        width={size}
        height={size}
        alt=""
        onError={() => setFailedPhoto(profile.photo ?? null)}
      />
    );
  return (
    <svg
      className={`profile-avatar ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect width="64" height="64" rx={variant === 4 ? 20 : 32} fill={color} />
      <g
        stroke="#302a32"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {variant === 1 ? (
          <>
            <path d="m16 28 9-4-9-4m23 3h8" />
            <path d="M23 40q9 8 18-1" />
          </>
        ) : variant === 2 ? (
          <>
            <path d="M12 22h40m-35 1 2 11h10l2-11m3 0 2 11h10l2-11m-19 3h7" />
            <path d="M26 43q6 4 12-1" />
          </>
        ) : variant === 3 ? (
          <>
            <path
              d="m21 17 2 5 5 2-5 2-2 5-2-5-5-2 5-2Zm23 0 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"
              fill="#302a32"
              stroke="none"
            />
            <path d="M24 40q8 9 17 0" />
          </>
        ) : variant === 4 ? (
          <>
            <path d="M19 24h7m13 0h7" />
            <path d="M23 39q8 7 17 0" />
          </>
        ) : variant === 5 ? (
          <>
            <path d="M18 23q4-5 8 0m13 0q4-5 8 0" />
            <path d="M23 38h19q-9 17-19 0Z" fill="#302a32" />
            <path d="M28 43h9" stroke={color} />
          </>
        ) : (
          <>
            <ellipse
              cx="22"
              cy="25"
              rx="2.5"
              ry="4"
              fill="#302a32"
              stroke="none"
            />
            <ellipse
              cx="43"
              cy="25"
              rx="2.5"
              ry="4"
              fill="#302a32"
              stroke="none"
            />
            <path d="M23 39q9 9 18-1" />
          </>
        )}
      </g>
    </svg>
  );
}

export function ProfileSettings({
  open,
  onOpenChange,
  initial,
  onSave,
  onCompanionMemory,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: PlayerProfile;
  onSave: (profile: PlayerProfile) => void | Promise<void>;
  onCompanionMemory?: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const uploadSequence = useRef(0);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      setError("Give your people a name to call you.");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave({ ...draft, name, bio: draft.bio.trim() });
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Could not save your profile. Try again.",
      );
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="A face for your table."
      description="A name, a little personality, and you’re right at home."
    >
      {onCompanionMemory && (
        <button className="setting-action" onClick={onCompanionMemory}>
          Your AI companions & memory <ChevronRight size={18} />
        </button>
      )}
      <form className="profile-form" onSubmit={save}>
        <div className="profile-preview">
          <ProfileAvatar profile={draft} size={88} />
          <div>
            <strong>{draft.name.trim() || "Your alter ego"}</strong>
            <p>{draft.bio.trim() || "Good company. Excellent stories."}</p>
          </div>
        </div>
        <div className="profile-photo-controls">
          <label className="profile-photo-upload">
            Upload a photo
            <input
              aria-label="Upload a profile photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={preparing || saving}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const at = ++uploadSequence.current;
                setPreparing(true);
                setError("");
                try {
                  const photo = await prepareProfilePhoto(file);
                  if (at === uploadSequence.current)
                    setDraft((p) => ({ ...p, photo }));
                } catch (error) {
                  if (at === uploadSequence.current)
                    setError(
                      error instanceof Error
                        ? error.message
                        : "Could not open this photo.",
                    );
                } finally {
                  if (at === uploadSequence.current) setPreparing(false);
                }
              }}
            />
          </label>
          {draft.photo && (
            <button
              type="button"
              className="profile-photo-remove"
              disabled={saving || preparing}
              onClick={() => setDraft((p) => ({ ...p, photo: null }))}
            >
              Remove photo
            </button>
          )}
          <p>
            {preparing
              ? "Preparing your photo…"
              : "JPG, PNG or WebP · up to 10 MB. Photos are cropped to a square."}
          </p>
        </div>
        <label className="profile-field" htmlFor="profile-name">
          What should we call you?
          <input
            disabled={saving}
            id="profile-name"
            autoComplete="nickname"
            maxLength={20}
            value={draft.name}
            onChange={(e) => {
              setDraft((p) => ({ ...p, name: e.target.value }));
              setError("");
            }}
            placeholder="A name or a nickname"
          />
          <small>{draft.name.length}/20</small>
        </label>
        <fieldset className="avatar-fieldset">
          <legend>Pick a face</legend>
          <div className="avatar-options">
            {Array.from({ length: 6 }, (_, avatar) => (
              <button
                type="button"
                disabled={preparing || saving}
                key={avatar}
                aria-label={`Avatar ${avatar + 1}`}
                aria-pressed={!draft.photo && draft.avatar === avatar}
                onClick={() => setDraft((p) => ({ ...p, avatar, photo: null }))}
              >
                <ProfileAvatar
                  profile={{ ...draft, avatar, photo: null }}
                  size={48}
                />
                {!draft.photo && draft.avatar === avatar && (
                  <span>
                    <Check size={10} />
                  </span>
                )}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="avatar-fieldset">
          <legend>Your colour</legend>
          <div className="avatar-color-options">
            {avatarColors.map((color, i) => (
              <button
                disabled={saving}
                key={color}
                type="button"
                style={{ background: color }}
                aria-label={
                  ["Lavender", "Citrus", "Terracotta", "Rose", "Mint", "Sand"][
                    i
                  ]
                }
                aria-pressed={draft.color === i}
                onClick={() => setDraft((p) => ({ ...p, color: i }))}
              >
                {draft.color === i && <Check size={15} />}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="profile-field" htmlFor="profile-bio">
          A little about you
          <span className="field-hint">
            Your role in the group chat. An inside joke. Anything that feels
            like you.
          </span>
          <textarea
            disabled={saving}
            id="profile-bio"
            maxLength={120}
            rows={2}
            value={draft.bio}
            onChange={(e) => setDraft((p) => ({ ...p, bio: e.target.value }))}
            placeholder="Probably asking for one more round."
          />
          <small>{draft.bio.length}/120</small>
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button
          className="button button-primary full-width"
          type="submit"
          disabled={preparing || saving}
        >
          {saving ? "Saving…" : "That’s me"}
          <ChevronRight size={18} />
        </button>
        <p className="profile-footnote">
          Saved to your profile. Your name, photo or avatar, and bio are shared
          with verified players and people in your game room.
        </p>
      </form>
    </Modal>
  );
}
