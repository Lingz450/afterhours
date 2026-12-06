import { useEffect, useRef, useState } from "react";
import { readLocal, writeLocal } from "./storage";

export const avatarColors = [
  "#c0aff2",
  "#d4e895",
  "#f48b6d",
  "#f0adc2",
  "#a8d9cc",
  "#e9cf9d",
];
export interface PlayerProfile {
  isCompanion?: boolean;
  companionKey?: string;
  name: string;
  bio: string;
  color: number;
  avatar: number;
  photo?: string | null;
}
export const emptyProfile: PlayerProfile = {
  name: "",
  bio: "",
  color: 0,
  avatar: 0,
};
export function isProfile(value: unknown): value is PlayerProfile {
  if (!value || typeof value !== "object") return false;
  const p = value as PlayerProfile;
  return (
    typeof p.name === "string" &&
    p.name.length <= 20 &&
    typeof p.bio === "string" &&
    p.bio.length <= 120 &&
    Number.isInteger(p.color) &&
    p.color >= 0 &&
    p.color < avatarColors.length &&
    Number.isInteger(p.avatar) &&
    p.avatar >= 0 &&
    p.avatar <= 5 &&
    (p.photo == null ||
      (typeof p.photo === "string" &&
        p.photo.length <= 90000 &&
        /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.photo)))
  );
}
export function useProfile() {
  const [profile, setProfile] = useState<PlayerProfile>(() =>
    readLocal("profile", emptyProfile, isProfile),
  );
  const [syncState, setSyncState] = useState<
    "local" | "saving" | "synced" | "error"
  >("local");
  const generation = useRef(0);
  useEffect(() => {
    const abort = new AbortController();
    const at = generation.current;
    void fetch("/api/profile", { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (
          data?.profile &&
          isProfile(data.profile) &&
          at === generation.current
        ) {
          setProfile(data.profile);
          writeLocal("profile", data.profile);
          setSyncState("synced");
        }
      })
      .catch(() => {});
    return () => abort.abort();
  }, []);
  const save = async (next: PlayerProfile) => {
    const at = ++generation.current;
    setProfile(next);
    writeLocal("profile", next);
    writeLocal("chat-name", next.name);
    setSyncState("saving");
    try {
      const response = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (at === generation.current)
        setSyncState(response.ok ? "synced" : "error");
      return response.ok;
    } catch {
      if (at === generation.current) setSyncState("error");
      return false;
    }
  };
  return { profile, save, syncState };
}
