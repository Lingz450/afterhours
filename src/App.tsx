import { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  ArrowRight,
  Bookmark,
  Check,
  RotateCcw,
  Settings2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { type Mode, type Prompt } from "./data/prompts";
import {
  createSession,
  defaultConfig,
  type Config,
  type Session,
} from "./lib/game";
import {
  isConfig,
  isPromptList,
  isSession,
  readLocal,
  writeLocal,
} from "./lib/storage";
import { useSound } from "./lib/sound";
import { Star } from "./components/Art";
import { Modal } from "./components/Modal";
import { Setup } from "./components/Setup";
import { Lobby, Logo } from "./components/Lobby";
import { Shelf } from "./components/Shelf";
import { Preferences } from "./components/Preferences";
import SwipeToast from "./components/reactbits/SwipeToast";
import { SessionTable } from "./components/SessionTable";
import { GuestRoom } from "./components/GuestRoom";
import { useProfile } from "./lib/profile";
import { ProfileAvatar, ProfileSettings } from "./components/ProfileSettings";

type Notice = { id: number; title: string; description?: string };

export default function App() {
  const { profile, save: saveProfile, syncState: profileSync } = useProfile();
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileKey, setProfileKey] = useState(0);
  const editProfile = () => {
    setProfileKey((k) => k + 1);
    setProfileOpen(true);
  };
  const changeProfileName = (name: string) => saveProfile({ ...profile, name });
  const profileModal = (
    <ProfileSettings
      key={profileKey}
      open={profileOpen}
      onOpenChange={setProfileOpen}
      initial={profile}
      onSave={(next) => {
        saveProfile(next);
        setProfileOpen(false);
      }}
    />
  );
  const [guestRoom, setGuestRoom] = useState(() => {
    const room = new URLSearchParams(location.search).get("room");
    return room && /^[a-f0-9-]{36}$/i.test(room) ? room : null;
  });
  const [view, setView] = useState<"lobby" | "game">("lobby");
  const [session, setSessionState] = useState<Session | null>(() =>
    readLocal("session", null, (v) => v === null || isSession(v)),
  );
  const [config, setConfig] = useState<Config>(() =>
    readLocal("config", defaultConfig, isConfig),
  );
  const [favorites, setFavorites] = useState<Prompt[]>(() =>
    readLocal("favorites", [], isPromptList),
  );
  const [custom, setCustom] = useState<Prompt[]>(() =>
    readLocal("custom", [], isPromptList),
  );
  const [sound, setSound] = useState(() =>
    readLocal("sound", false, (v) => typeof v === "boolean"),
  );
  const [setup, setSetup] = useState<Mode | null>(null);
  const [help, setHelp] = useState(false);
  const [settings, setSettings] = useState(false);
  const [shelf, setShelf] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [seen, setSeen] = useState<string[]>(() => [
    ...new Set([
      ...(session?.used ?? []),
      ...readLocal<string[]>(
        "seen",
        [],
        (v) => Array.isArray(v) && v.every((x) => typeof x === "string"),
      ),
    ]),
  ]);
  const [resetOpen, setResetOpen] = useState(false);
  const [setupKey, setSetupKey] = useState(0);
  const playSound = useSound(sound);
  const notify = (title: string, description?: string) =>
    setNotice({ id: Date.now(), title, description });
  const setSession = (s: Session | null) => {
    setSessionState(s);
    if (s) {
      const updated = [...new Set([...seen, ...s.used])];
      setSeen(updated);
      writeLocal("seen", updated);
      const fresh = s.used.filter((id) => !seen.includes(id));
      if (profileSync === "synced" && fresh.length)
        void fetch("/api/history", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: fresh.slice(0, 2000) }),
        }).catch(() => {});
    }
    if (!writeLocal("session", s))
      notify(
        "Your browser can’t save this night.",
        "Keep this tab open to continue.",
      );
  };
  useEffect(() => {
    writeLocal("config", config);
  }, [config]);
  useEffect(() => {
    writeLocal("favorites", favorites);
  }, [favorites]);
  useEffect(() => {
    writeLocal("custom", custom);
  }, [custom]);
  useEffect(() => {
    writeLocal("sound", sound);
  }, [sound]);
  useEffect(() => {
    if (profileSync !== "synced") return;
    const abort = new AbortController();
    void fetch("/api/history", { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (
          !Array.isArray(data?.ids) ||
          !data.ids.every((id: unknown) => typeof id === "string")
        )
          return;
        const local = readLocal<string[]>("seen", []);
        const merged = [...new Set<string>([...local, ...data.ids])];
        setSeen((previous) => [...new Set([...previous, ...merged])]);
        writeLocal("seen", merged);
        setSessionState((previous) =>
          previous
            ? { ...previous, used: [...new Set([...previous.used, ...merged])] }
            : null,
        );
        const saved = readLocal<Session | null>(
          "session",
          null,
          (v) => v === null || isSession(v),
        );
        if (saved)
          writeLocal("session", {
            ...saved,
            used: [...new Set([...saved.used, ...merged])],
          });
        if (local.length)
          void fetch("/api/history", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ids: local.slice(0, 2000) }),
          }).catch(() => {});
      })
      .catch(() => {});
    return () => abort.abort();
  }, [profileSync]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [view]);
  const startSetup = (mode: Mode) => {
    playSound();
    setSetupKey((k) => k + 1);
    setSetup(mode);
  };
  const start = (nextConfig: Config) => {
    setConfig(nextConfig);
    setSession(createSession(nextConfig, custom, seen));
    setSetup(null);
    setView("game");
    playSound(true);
  };
  const save = (p: Prompt) => {
    const has = favorites.some((f) => f.id === p.id);
    setFavorites((fs) => (has ? fs.filter((f) => f.id !== p.id) : [p, ...fs]));
    notify(
      has ? "Back in the deck." : "That one’s a keeper.",
      has
        ? "Card removed from your saved collection."
        : "Find it in your saved cards.",
    );
    playSound();
  };
  const home = () => setView("lobby");
  const toggleSound = () => {
    setSound((s) => !s);
    notify(
      sound ? "A quieter kind of night." : "Sound is on.",
      sound ? "Sound effects off." : "Soft sounds for little moments.",
    );
  };
  if (guestRoom)
    return (
      <MotionConfig reducedMotion="user">
        <GuestRoom
          id={guestRoom}
          profile={profile}
          onProfileNameChange={changeProfileName}
          onEditProfile={editProfile}
          onLeave={() => {
            history.replaceState(null, "", location.pathname);
            setGuestRoom(null);
          }}
        />
        {profileModal}
      </MotionConfig>
    );
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: "spring", stiffness: 200, damping: 27, mass: 1 }}
    >
      <div className={view === "lobby" ? "landing-site" : "game-site"}>
      <a className="skip-link" href="#main">
        Skip to the game
      </a>
      {view === "lobby" && (
        <header className="site-header">
          <div className="header-inner">
            <Logo onClick={home} />
            <nav aria-label="Main navigation">
              <a href="#decks-heading">The games</a>
              <button onClick={() => setHelp(true)}>The house rules</button>
            </nav>
            <div className="header-controls">
              <button
                className="header-profile"
                aria-label="Your profile"
                onClick={editProfile}
              >
                <ProfileAvatar profile={profile} size={31} />
              </button>
              <button
                className="saved-link"
                aria-label="Your cards"
                onClick={() => setShelf(true)}
              >
                <Bookmark size={16} />
                <span>Your cards</span>
                {favorites.length > 0 && (
                  <span className="saved-count">{favorites.length}</span>
                )}
              </button>
              <span className="header-divider" />
              <button
                className="icon-button"
                aria-label={sound ? "Mute sound" : "Enable sound"}
                onClick={toggleSound}
              >
                {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
              </button>
              <button
                className="icon-button"
                aria-label="Settings"
                onClick={() => setSettings(true)}
              >
                <Settings2 size={18} />
              </button>
            </div>
          </div>
        </header>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          {view === "lobby" ? (
            <Lobby
              onStart={startSetup}
              onHelp={() => setHelp(true)}
              onShelf={() => setShelf(true)}
              favoritesCount={favorites.length}
              session={session}
              onResume={() => setView("game")}
            />
          ) : session ? (
            <SessionTable
              key={session.id}
              session={session}
              setSession={setSession}
              custom={custom}
              onHome={home}
              onSave={save}
              favorites={favorites}
              onSound={toggleSound}
              sound={sound}
              onSettings={() => setSettings(true)}
              playSound={playSound}
              onStart={startSetup}
              profile={profile}
              onProfileNameChange={changeProfileName}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>
      {view === "lobby" && (
        <footer className="site-footer">
          <div>
            <span>Made for the nights you didn’t plan.</span>
            <span className="footer-right">
              PASS THE PHONE. KEEP THE COMPANY.
              <Star />
              <span>18+</span>
            </span>
          </div>
        </footer>
      )}
      <Setup
        key={setupKey}
        open={setup !== null}
        onOpenChange={(v) => {
          if (!v) setSetup(null);
        }}
        initial={{ ...config, mode: setup ?? config.mode }}
        onStart={start}
      />
      <Modal
        open={help}
        onOpenChange={setHelp}
        title="Good nights. Simple rules."
        description="Put the phone in the middle. Bring your people closer."
      >
        <ol className="rules-list">
          <li>
            <span>01</span>
            <div>
              <h3>Find your people.</h3>
              <p>
                Add 2–12 names, pick a deck, and choose how bold you’re feeling.
                Most Likely To needs at least 3.
              </p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>Let the cards talk.</h3>
              <p>
                Pick truth or dare, share a story, or make a choice. Mix it up
                rotates the decks each round.
              </p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>No peeking.</h3>
              <p>
                For group games, pass the phone. Everyone votes privately before
                the room’s answers are revealed.
              </p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <h3>A pass is a pass.</h3>
              <p>
                Skip anything, no explanation needed. Dares never require drinks
                or physical contact. Keep real stories in the room.
              </p>
            </div>
          </li>
        </ol>
        <div className="room-pledge">
          <strong>What happens afterhours stays afterhours.</strong>
          <span>Keep the stories in the room. Ask before sharing.</span>
        </div>
        <button
          className="button button-primary full-width"
          onClick={() => {
            setHelp(false);
            startSetup("mix");
          }}
        >
          Got it. Deal me in.
          <ArrowRight size={18} />
        </button>
      </Modal>
      <Preferences
        profileSync={profileSync}
        profile={profile}
        onEditProfile={() => {
          setSettings(false);
          setTimeout(editProfile, 350);
        }}
        open={settings}
        onOpenChange={setSettings}
        sound={sound}
        setSound={setSound}
        includeCustom={config.includeCustom}
        setIncludeCustom={(includeCustom) =>
          setConfig((c) => ({ ...c, includeCustom }))
        }
        hasSession={!!session}
        seenCount={seen.length}
        onResetHistory={() => {
          setSettings(false);
          setResetOpen(true);
        }}
        onClearSession={() => {
          setSession(null);
          setSettings(false);
          home();
          notify(
            "A fresh start.",
            "Saved game cleared. Your cards and played-card history are still here.",
          );
        }}
        notify={notify}
      />
      <Modal
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Shuffle the memories?"
        description="This clears the played-card history and the current game. Questions you have already seen can appear again. Your saved and custom cards stay here."
      >
        <div className="modal-button-row">
          <button
            className="button button-secondary"
            onClick={() => setResetOpen(false)}
          >
            Keep avoiding repeats
          </button>
          <button
            className="button button-primary"
            onClick={() => {
              setSeen([]);
              if (profileSync === "synced")
                void fetch("/api/history/reset", { method: "POST" }).catch(
                  () => {},
                );
              writeLocal("seen", []);
              setSession(null);
              setResetOpen(false);
              home();
              notify(
                "The whole deck is fresh again.",
                "Card history reset at your request.",
              );
            }}
          >
            Reset card history
            <RotateCcw size={16} />
          </button>
        </div>
      </Modal>
      <Shelf
        open={shelf}
        onOpenChange={setShelf}
        favorites={favorites}
        custom={custom}
        onUnsave={save}
        onAdd={(p) => {
          setCustom((c) => [p, ...c]);
          notify("Your card is in.", "A little inside joke for the next game.");
        }}
        onDelete={(p) => {
          setCustom((c) => c.filter((x) => x.id !== p.id));
          notify("Card removed.", "The rest of your deck is right here.");
        }}
      />
      {profileModal}
      {notice && (
        <SwipeToast
          key={notice.id}
          title={notice.title}
          description={notice.description}
          icon={<Check size={18} />}
          background="#353137"
          color="#f5f2eb"
          fuseColor="#d4e895"
          radius={15}
          closeButton
          duration={3500}
          onClose={() => setNotice((n) => (n?.id === notice.id ? null : n))}
        />
      )}
      </div>
    </MotionConfig>
  );
}
