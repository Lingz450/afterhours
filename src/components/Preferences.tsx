import {
  ArrowUpRight,
  Expand,
  LockKeyhole,
  RotateCcw,
  Trash2,
  Volume2,
} from "lucide-react";
import { Modal } from "./Modal";
import { Switch } from "./ui/switch";
import { CardsIcon } from "./Art";
import { ProfileAvatar } from "./ProfileSettings";
import type { PlayerProfile } from "../lib/profile";

export function Preferences({
  open,
  onOpenChange,
  sound,
  setSound,
  includeCustom,
  setIncludeCustom,
  hasSession,
  onClearSession,
  seenCount,
  onResetHistory,
  notify,
  profile,
  onEditProfile,
  profileSync,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  sound: boolean;
  setSound: (value: boolean) => void;
  includeCustom: boolean;
  setIncludeCustom: (value: boolean) => void;
  hasSession: boolean;
  onClearSession: () => void;
  seenCount: number;
  onResetHistory: () => void;
  notify: (title: string, description?: string) => void;
  profile: PlayerProfile;
  onEditProfile: () => void;
  profileSync: "local" | "saving" | "synced" | "error";
}) {
  const fullscreen = () => {
    if (!document.fullscreenElement)
      void document.documentElement
        .requestFullscreen()
        .catch(() =>
          notify(
            "Fullscreen isn’t available here.",
            "Open the preview in your browser to use fullscreen.",
          ),
        );
    else void document.exitFullscreen();
  };
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Make yourself at home."
      description="A few little things to get the night just right."
    >
      <button className="profile-settings-link" onClick={onEditProfile}>
        <ProfileAvatar profile={profile} size={43} />
        <span>
          <strong>{profile.name || "Set up your profile"}</strong>
          <small>
            {profileSync === "synced"
              ? "Profile and card history sync is on."
              : profileSync === "saving"
                ? "Saving your profile…"
                : profileSync === "error"
                  ? "Saved here. Cloud sync will need another try."
                  : "Name, face, colour, a little about you."}
          </small>
        </span>
        <ArrowUpRight size={17} />
      </button>
      <div className="setting-row">
        <label htmlFor="sound-setting">
          <Volume2 size={19} />
          <span>
            Soft sound effects
            <span className="field-hint">
              Little sounds for choices and reveals.
            </span>
          </span>
        </label>
        <Switch id="sound-setting" checked={sound} onCheckedChange={setSound} />
      </div>
      <div className="setting-row">
        <label htmlFor="custom-setting">
          <CardsIcon size={20} />
          <span>
            Include your own cards
            <span className="field-hint">
              Mix your creations into future games.
            </span>
          </span>
        </label>
        <Switch
          id="custom-setting"
          checked={includeCustom}
          onCheckedChange={setIncludeCustom}
        />
      </div>
      <button className="setting-action" onClick={fullscreen}>
        <Expand size={18} />
        <span>Give the game the whole screen</span>
        <ArrowUpRight size={17} />
      </button>
      <div className="privacy-note">
        <LockKeyhole size={21} />
        <div>
          <strong>Just between your people.</strong>
          <p>
            Profiles and played-card history sync when profile sync is on. Saved
            cards and game progress stay in this browser. Individual votes clear
            after each round. Reduced motion follows your device settings. Chat
            and voice notes are held temporarily by this room’s server.
          </p>
        </div>
      </div>
      <div className="history-note">
        <strong>{seenCount} cards remembered.</strong>
        <p>
          We keep used cards out of new games, even after a refresh. The same
          browser keeps the same history.
        </p>
        {seenCount > 0 && (
          <button className="quiet-button" onClick={onResetHistory}>
            <RotateCcw size={14} />
            Let seen cards back in…
          </button>
        )}
      </div>
      {hasSession && (
        <button className="quiet-button clear-session" onClick={onClearSession}>
          <Trash2 size={15} />
          Clear saved game
        </button>
      )}
    </Modal>
  );
}
