import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { DropdownMenu } from "radix-ui";
import {
  ArrowUpRight,
  Bookmark,
  CircleHelp,
  Globe,
  Menu,
  Settings2,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { LandingAccount } from "../lib/landing-account";
import { emptyProfile } from "../lib/profile";
import { Logo } from "./Lobby";
import { ProfileAvatar } from "./ProfileSettings";
import Magnet from "./reactbits/Magnet";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader({
  account,
  count,
  sound,
  onHome,
  onStart,
  onOnline,
  onHelp,
  onShelf,
  onProfile,
  onSound,
  onSettings,
}: {
  account: LandingAccount;
  count: number;
  sound: boolean;
  onHome: () => void;
  onStart: () => void;
  onOnline: () => void;
  onHelp: () => void;
  onShelf: () => void;
  onProfile: () => void;
  onSound: () => void;
  onSettings: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const indicator = (index: number) =>
    highlight === index && (
      <motion.span
        className="header-nav-indicator"
        layoutId="header-nav-indicator"
        aria-hidden="true"
        transition={
          reduced
            ? { duration: 0 }
            : { type: "spring", stiffness: 160, damping: 25 }
        }
      />
    );
  return (
    <motion.header
      className="site-header modern-header"
      initial={reduced ? false : { opacity: 0.85, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="header-inner">
        <Magnet
          wrapperClassName="header-brand-magnet"
          padding={10}
          maxOffset={2}
          magnetStrength={15}
          spring={{ stiffness: 90, damping: 20 }}
        >
          <Logo onClick={onHome} />
        </Magnet>
        <nav
          aria-label="Main navigation"
          onPointerLeave={() => setHighlight(null)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setHighlight(null);
          }}
        >
          <button
            onClick={onOnline}
            onPointerEnter={() => setHighlight(3)}
            onFocus={() => setHighlight(3)}
          >
            Find a player{indicator(3)}
          </button>
          <a
            href="#decks-heading"
            onPointerEnter={() => setHighlight(0)}
            onFocus={() => setHighlight(0)}
          >
            The games{indicator(0)}
          </a>
          <button
            onClick={onHelp}
            onPointerEnter={() => setHighlight(1)}
            onFocus={() => setHighlight(1)}
          >
            How to play{indicator(1)}
          </button>
          <button
            aria-label="Your cards"
            onClick={onShelf}
            onPointerEnter={() => setHighlight(2)}
            onFocus={() => setHighlight(2)}
          >
            Your cards
            {count > 0 && <span className="nav-saved-count">{count}</span>}
            {indicator(2)}
          </button>
        </nav>
        <div className="header-controls">
          <Magnet
            wrapperClassName="header-play-magnet"
            padding={18}
            maxOffset={3}
            magnetStrength={10}
            spring={{ stiffness: 90, damping: 20 }}
          >
            <button className="header-play" onClick={onStart}>
              Invite someone <ArrowUpRight size={17} />
            </button>
          </Magnet>
          <ThemeToggle />
          <button
            className={`header-profile${account.profile ? " has-name" : ""}`}
            aria-label={
              account.profile
                ? `Your online profile: ${account.profile.name}`
                : "Your profile"
            }
            title={account.profile ? account.profile.name : "Your profile"}
            aria-busy={account.phase === "loading"}
            onClick={onProfile}
          >
            {account.phase === "loading" ? (
              <span className="header-profile-pending" aria-hidden="true" />
            ) : (
              <ProfileAvatar
                profile={account.profile ?? emptyProfile}
                size={32}
              />
            )}
            {account.profile && (
              <span className="header-profile-name">{account.profile.name}</span>
            )}
          </button>
          <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
            <DropdownMenu.Trigger
              className="header-menu-trigger"
              aria-label="Open menu"
              title="Menu"
            >
              <Menu size={21} strokeWidth={1.5} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                className="header-menu"
                align="end"
                sideOffset={12}
                collisionPadding={16}
              >
                <DropdownMenu.Item
                  className="header-menu-item menu-play"
                  onSelect={onStart}
                >
                  Invite someone <ArrowUpRight size={18} />
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="header-menu-item menu-mobile"
                  asChild
                >
                  <a href="#decks-heading">
                    The games <ArrowUpRight size={17} />
                  </a>
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="header-menu-item menu-mobile"
                  onSelect={onOnline}
                >
                  Find a player
                  <Globe size={17} />
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="header-menu-item menu-mobile"
                  onSelect={onHelp}
                >
                  How to play <CircleHelp size={17} />
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="header-menu-item menu-mobile"
                  onSelect={onShelf}
                >
                  Your cards <Bookmark size={17} />
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="header-menu-separator menu-mobile" />
                <DropdownMenu.Item
                  className="header-menu-item"
                  onSelect={onSound}
                >
                  {sound ? "Mute sound" : "Enable sound"}
                  {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="header-menu-item"
                  onSelect={onSettings}
                >
                  Settings <Settings2 size={17} />
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    </motion.header>
  );
}
