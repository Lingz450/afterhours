import { lazy, Suspense, useEffect, useState } from "react";
import { MotionConfig } from "motion/react";
import { ArrowRight, Check, UserRound, Volume2 } from "lucide-react";
import { prompts, type Mode, type Prompt } from "./data/prompts";
import { isPromptList, readLocal, writeLocal } from "./lib/storage";
import { useSound } from "./lib/sound";
import { useLandingAccount } from "./lib/landing-account";
import { SiteHeader } from "./components/SiteHeader";
import { Modal } from "./components/Modal";
import { Lobby } from "./components/Lobby";
import { Shelf } from "./components/Shelf";
import { ProfileSettings } from "./components/ProfileSettings";
import { Switch } from "./components/ui/switch";
import SwipeToast from "./components/reactbits/SwipeToast";
import { TableLoading } from "./components/TableLoading";
import { PublicInfo } from "./components/PublicInfo";

type Notice = { id: number; title: string; description?: string };
const OnlineExperience = lazy(() => import("./components/OnlineExperience"));
const ReviewConsole = lazy(() =>
  import("./components/CommunityHub").then((m) => ({
    default: m.ReviewConsole,
  })),
);
const currentCards = new Map(prompts.map((card) => [card.id, card]));

export default function App() {
  const [online, setOnline] = useState(() => {
    const query = new URLSearchParams(location.search);
    return query.has("online") || query.has("room");
  });
  const [favorites, setFavorites] = useState<Prompt[]>(() =>
    readLocal<Prompt[]>("favorites", [], isPromptList).map((card) =>
      card.custom ? card : (currentCards.get(card.id) ?? card),
    ),
  );
  const [custom, setCustom] = useState<Prompt[]>(() =>
    readLocal("custom", [], isPromptList),
  );
  const [sound, setSound] = useState(() =>
    readLocal("sound", false, (value) => typeof value === "boolean"),
  );
  const [help, setHelp] = useState(false);
  const [settings, setSettings] = useState(false);
  const [shelf, setShelf] = useState(false);
  const { account, save: saveAccountProfile } = useLandingAccount();
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileKey, setProfileKey] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const playSound = useSound(sound);
  useEffect(() => {
    writeLocal("favorites", favorites);
  }, [favorites]);
  useEffect(() => {
    writeLocal("custom", custom);
  }, [custom]);
  useEffect(() => {
    writeLocal("sound", sound);
  }, [sound]);
  const notify = (title: string, description?: string) =>
    setNotice({ id: Date.now(), title, description });
  const showOnline = (mode: Mode = "mix", intent = "invite") => {
    history.replaceState(null, "", `/?online&deck=${mode}&intent=${intent}`);
    setOnline(true);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const start = (mode: Mode) => {
    playSound();
    showOnline(mode);
  };
  // Signed in: the profile opens in the same editor as inside a room.
  // Signed out: it leads to sign-in, as before.
  const openProfile = () => {
    if (account.phase === "signed-in") {
      setProfileKey((key) => key + 1);
      setEditingProfile(true);
    } else showOnline();
  };
  const home = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const toggleSound = () => {
    setSound((value) => !value);
    notify(sound ? "Sound effects off." : "Sound is on.");
  };
  const save = (prompt: Prompt) => {
    const has = favorites.some((card) => card.id === prompt.id);
    setFavorites((cards) =>
      has ? cards.filter((card) => card.id !== prompt.id) : [prompt, ...cards],
    );
    notify(has ? "Back in the deck." : "That one’s a keeper.");
  };
  const leaveOnline = () => {
    history.replaceState(null, "", location.pathname);
    setOnline(false);
  };
  const infoPage = new URLSearchParams(location.search).get("page");
  if (infoPage === "review")
    return (
      <Suspense fallback={<p role="status">Opening safety review…</p>}>
        <ReviewConsole />
      </Suspense>
    );
  if (
    infoPage &&
    ["safety", "terms", "help", "contact", "unsubscribe"].includes(infoPage)
  )
    return <PublicInfo page={infoPage} />;
  if (online)
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<TableLoading onHome={leaveOnline} />}>
          <OnlineExperience onHome={leaveOnline} />
        </Suspense>
      </MotionConfig>
    );
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ type: "spring", stiffness: 200, damping: 27, mass: 1 }}
    >
      <div className="landing-site">
        <a className="skip-link" href="#main">
          Skip to the game
        </a>
        <SiteHeader
          account={account}
          count={favorites.length}
          sound={sound}
          onHome={home}
          onStart={() => start("mix")}
          onOnline={() => showOnline("mix", "find")}
          onHelp={() => setHelp(true)}
          onShelf={() => setShelf(true)}
          onProfile={openProfile}
          onSound={toggleSound}
          onSettings={() => setSettings(true)}
        />
        <Lobby
          onStart={start}
          onCompanions={() => showOnline("mix", "companion")}
          onOnline={() => showOnline("mix", "find")}
          onHelp={() => setHelp(true)}
          onShelf={() => setShelf(true)}
          favoritesCount={favorites.length}
          session={null}
          onResume={() => showOnline()}
        />
        <footer className="site-footer">
          <div>
            <span className="footer-brand">afterhours.</span>
            <span>For adults 18+</span>
            <nav aria-label="Help and privacy">
              <a href="/?page=safety">Safety & privacy</a>
              <a href="/?page=terms">House rules & terms</a>
              <a href="/?page=help">Help</a>
              <a href="/?page=contact">Contact</a>
            </nav>
          </div>
        </footer>
        <Modal
          open={help}
          onOpenChange={setHelp}
          title="Good nights. Simple rules."
          description="Your people. Their own accounts. One private table."
        >
          <ol className="rules-list">
            <li>
              <span>01</span>
              <div>
                <h3>Find your people.</h3>
                <p>
                  Sign in, verify your email, and send your invite link. Two
                  people is the minimum; up to eight can play, each with their
                  own account. Most games work for any group; Both Sides is for
                  exactly two and Who Said It? needs three or more.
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
                  Pick from your own device. Choices stay private until the room
                  is ready to reveal them together.
                </p>
              </div>
            </li>
            <li>
              <span>04</span>
              <div>
                <h3>A pass is a pass.</h3>
                <p>
                  Skip anything, no explanation needed. Dares never require
                  drinks or physical contact. Keep real stories in the room.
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
              start("mix");
            }}
          >
            Got it. Deal me in.
            <ArrowRight size={18} />
          </button>
        </Modal>
        <Modal
          open={settings}
          onOpenChange={setSettings}
          title="Make it yours."
          description="A few things to settle before the first card."
        >
          <button
            className="setting-action"
            onClick={() => {
              setSettings(false);
              openProfile();
            }}
          >
            <UserRound size={20} />
            <span>Your account and profile</span>
            <ArrowRight size={18} />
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
            <Switch
              id="sound-setting"
              checked={sound}
              onCheckedChange={setSound}
            />
          </div>
          <p className="privacy-note">
            Players join through their verified accounts. A typed nickname
            cannot add someone to a room.
          </p>
        </Modal>
        {account.profile && (
          <ProfileSettings
            key={profileKey}
            open={editingProfile}
            onOpenChange={setEditingProfile}
            onCompanionMemory={() => {
              setEditingProfile(false);
              showOnline("mix", "companion-memory");
            }}
            initial={account.profile}
            onSave={(next) =>
              saveAccountProfile(next).then(() => setEditingProfile(false))
            }
          />
        )}
        <Shelf
          open={shelf}
          onOpenChange={setShelf}
          favorites={favorites}
          custom={custom}
          onUnsave={save}
          onAdd={(prompt) => {
            setCustom((cards) => [prompt, ...cards]);
            notify("Your card is in.", "Saved to your collection.");
          }}
          onDelete={(prompt) => {
            setCustom((cards) => cards.filter((card) => card.id !== prompt.id));
            notify("Card removed.");
          }}
        />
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
            onClose={() =>
              setNotice((current) =>
                current?.id === notice.id ? null : current,
              )
            }
          />
        )}
      </div>
    </MotionConfig>
  );
}
