import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  Plus,
  Users,
  X,
  Timer,
  Shuffle,
  Heart,
} from "lucide-react";
import {
  games,
  heatDescriptions,
  heatLabels,
  type Heat,
  type Mode,
} from "../data/prompts";
import { validatePlayers, type Config } from "../lib/game";
import { Modal } from "./Modal";
import { Switch } from "./ui/switch";
import JellyRadio from "./reactbits/JellyRadio";
import GlideSelect from "./reactbits/GlideSelect";
import SloshGauge from "./reactbits/SloshGauge";

export function Setup({
  open,
  onOpenChange,
  initial,
  onStart,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: Config;
  onStart: (config: Config) => void;
}) {
  const [config, setConfig] = useState<Config>(initial);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const update = (part: Partial<Config>) => {
    setConfig((c) => ({ ...c, ...part }));
    setError("");
  };
  const addPlayer = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (config.players.length >= 12) {
      setError("A full house! There is room for up to 12 players.");
      return;
    }
    if (config.players.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setError("That name is already in the room. Try a nickname.");
      return;
    }
    update({ players: [...config.players, trimmed] });
    setName("");
  };
  const start = () => {
    const players = name.trim()
      ? [...config.players, name.trim()]
      : config.players;
    const problem = validatePlayers(players, config.mode);
    if (problem) {
      setError(problem);
      return;
    }
    if (!accepted) {
      setError("Confirm everyone is 18+ and happy to play.");
      return;
    }
    onStart({ ...config, players });
  };
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Who's coming over?"
      description="Add your people. Set the mood. We’ll take it from here."
      className="setup-dialog"
    >
      <div className="field-heading">
        <label htmlFor="player-name">The guest list</label>
        <span>{config.players.length}/12 players</span>
      </div>
      <form
        className="player-input"
        onSubmit={(e) => {
          e.preventDefault();
          addPlayer();
        }}
      >
        <Users size={18} />
        <input
          autoComplete="off"
          id="player-name"
          placeholder="A name, a nickname, your alter ego…"
          maxLength={20}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError("");
          }}
        />
        <button
          type="submit"
          className="icon-button add-player"
          aria-label="Add player"
        >
          <Plus size={20} />
        </button>
      </form>
      <div className="player-chips" aria-live="polite">
        <AnimatePresence initial={false}>
          {config.players.map((player, i) => (
            <motion.span
              layout
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.75, opacity: 0 }}
              className="player-chip"
              key={player}
            >
              <span className={`avatar avatar-${i % 4}`}>
                {player[0].toUpperCase()}
              </span>
              {player}
              <button
                className="remove-player"
                aria-label={`Remove ${player}`}
                onClick={() =>
                  update({
                    players: config.players.filter((p) => p !== player),
                  })
                }
              >
                <X size={13} />
              </button>
            </motion.span>
          ))}
        </AnimatePresence>
        {!config.players.length && (
          <span className="empty-guests">
            Two makes a game. Three makes a story.
          </span>
        )}
      </div>
      <div className="setup-section">
        <div className="field-heading">
          <span>Tonight’s game</span>
          <GlideSelect
            size="lg"
            value={config.mode}
            onChange={(v) => update({ mode: v as Mode })}
            options={[
              { value: "mix", label: "Mix it up", tag: "ALL SEVEN" },
              ...games.map((g) => ({ value: g.id, label: g.name })),
            ]}
            ariaLabel="Tonight’s game"
            surfaceColor="#302e31"
            highlightColor="#454147"
            accentColor="#d4e895"
            textColor="#f5f2eb"
            menuWidth={238}
            align="right"
          />
        </div>
        <div className="mood-heading">
          <span>How well do you know each other?</span>
          <SloshGauge
            value={
              config.heat === "chill" ? 25 : config.heat === "bold" ? 57 : 90
            }
            width={24}
            height={35}
            radius={7}
            showValue={false}
            liquidColor={config.heat === "afterdark" ? "#f48b6d" : "#c0aff2"}
            glassColor="#363239"
            ariaLabel="Intensity"
          />
        </div>
        <JellyRadio
          value={config.heat}
          onChange={(v) => update({ heat: v as Heat })}
          items={Object.entries(heatLabels).map(([value, label]) => ({
            value,
            label,
          }))}
          size="lg"
          chipColor="#302e31"
          activeColor="#c0aff2"
          activeTextColor="#211e26"
          textColor="#f5f2eb"
          swell={0.08}
          barge={2}
          ariaLabel="Game intensity"
          className="heat-selector"
        />
        <p className="field-hint mood-description" aria-live="polite">
          {heatDescriptions[config.heat]}
        </p>
      </div>
      <div className="setting-row deep-setting">
        <label htmlFor="deep-questions">
          <Heart size={17} />
          <span>
            Go deeper
            <span className="field-hint">
              Friendship, trust, the things you don’t usually ask.
            </span>
          </span>
        </label>
        <Switch
          id="deep-questions"
          checked={config.deep}
          onCheckedChange={(deep) => update({ deep })}
        />
      </div>
      <div className="field-heading rounds-row">
        <span>Make a night of it</span>
        <GlideSelect
          size="lg"
          value={String(config.rounds)}
          onChange={(v) => update({ rounds: Number(v) })}
          options={[
            { value: "8", label: "8 rounds", tag: "QUICK ONE" },
            { value: "16", label: "16 rounds", tag: "SETTLE IN" },
            { value: "24", label: "24 rounds", tag: "STAY A WHILE" },
          ]}
          ariaLabel="Number of rounds"
          surfaceColor="#302e31"
          highlightColor="#454147"
          accentColor="#d4e895"
          textColor="#f5f2eb"
          menuWidth={230}
          align="right"
        />
      </div>
      <div className="setting-row">
        <label htmlFor="dare-timer">
          <Timer size={17} />
          <span>
            30-second dare timer
            <span className="field-hint">
              A little pressure. Entirely optional.
            </span>
          </span>
        </label>
        <Switch
          id="dare-timer"
          checked={config.timer}
          onCheckedChange={(timer) => update({ timer })}
        />
      </div>
      <label className="consent">
        <input
          type="checkbox"
          checked={accepted}
          onChange={(e) => {
            setAccepted(e.target.checked);
            setError("");
          }}
        />
        <span className="checkbox-visual">
          <Check size={13} />
        </span>
        <span>
          Everyone is 18+ and happy to play.
          <small>Pass any card. No explanations needed.</small>
        </span>
      </label>
      <div className="room-pledge"><strong>What happens afterhours stays afterhours.</strong><span>Keep the stories in the room. Ask before sharing.</span></div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button button-primary full-width" onClick={start}>
        {config.mode === "mix" ? <Shuffle size={18} /> : null}Let’s make it a
        night
        <ArrowRight size={19} />
      </button>
      <p className="setup-footnote">One device. Your people. No sign-up.</p>
    </Modal>
  );
}
