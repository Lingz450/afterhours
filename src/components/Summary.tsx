import { motion } from "motion/react";
import { ArrowRight, CheckCheck, RotateCcw } from "lucide-react";
import type { Session } from "../lib/game";
import type { Mode } from "../data/prompts";
import { Star } from "./Art";
import { Logo } from "./Lobby";

export function Summary({
  session,
  onHome,
  onStart,
}: {
  session: Session;
  onHome: () => void;
  onStart: (mode: Mode) => void;
}) {
  return (
    <main id="main" className="summary-page">
      <Logo onClick={onHome} />
      <motion.div
        className="summary-content"
        initial={{ y: 25, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <div className="summary-art">
          <Star />
          <CheckCheck size={48} />
        </div>
        <span className="eyebrow">
          {session.exhausted ? "NO RERUNS HERE" : "SAME PEOPLE. NEW STORIES."}
        </span>
        {session.exhausted ? (
          <h1>
            That deck’s
            <br />
            <span>all told.</span>
          </h1>
        ) : (
          <h1>
            One for the
            <br />
            <span>group chat.</span>
          </h1>
        )}
        <p>
          {session.exhausted
            ? "You’ve seen every available card in this pack and mood. Try a different intensity, turn off Go deeper, or pick another deck. We won’t repeat cards unless you reset history in settings."
            : `${session.config.players.join(", ")} — good company, as expected.`}
        </p>
        <div className="night-stats">
          <div>
            <strong>{session.completed}</strong>
            <span>rounds played</span>
          </div>
          <div>
            <strong>{session.skipped}</strong>
            <span>mysteries kept</span>
          </div>
          <div>
            <strong>{session.config.players.length}</strong>
            <span>good humans</span>
          </div>
        </div>
        <div className="summary-actions">
          <button
            className="button button-primary"
            onClick={() =>
              onStart(session.exhausted ? "mix" : session.config.mode)
            }
          >
            {session.exhausted ? "Try another mix" : "One more round?"}
            {session.exhausted ? (
              <ArrowRight size={18} />
            ) : (
              <RotateCcw size={18} />
            )}
          </button>
          <button className="button button-secondary" onClick={onHome}>
            Back to the living room
          </button>
        </div>
        <span className="summary-note">
          What happens afterhours stays afterhours.
        </span>
      </motion.div>
    </main>
  );
}
