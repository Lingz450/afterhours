import { useId } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { prompts, type GameId } from "../data/prompts";
import { ArrowUpRight, CornerDownLeft, RotateCw } from "lucide-react";
import FlipCard from "./reactbits/FlipCard";
import { FlameFrame } from "./FlameFrame";

export function DeckInsignia({ game }: { game: GameId }) {
  const id = useId();
  return (
    <svg
      className={`deck-insignia insignia-${game}`}
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={id}
          x1="20"
          y1="20"
          x2="160"
          y2="155"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="currentColor" stopOpacity=".4" />
          <stop offset=".32" stopColor="currentColor" />
          <stop offset=".58" stopColor="currentColor" stopOpacity=".6" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} strokeWidth="1.3">
        {["lies", "knowme", "together"].includes(game) &&
          Array.from({ length: 9 }, (_, i) =>
            game === "lies" ? (
              <path
                key={i}
                d={`M90 ${22 + i * 4} L${156 - i * 4} ${146 - i * 3} H${24 + i * 4} Z`}
              />
            ) : game === "knowme" ? (
              <ellipse
                key={i}
                cx="90"
                cy="90"
                rx={65 - i * 5}
                ry={35 - i * 2}
                transform={`rotate(${i * 20} 90 90)`}
              />
            ) : (
              <path
                key={i}
                d={`M90 ${143 - i * 6} C${5 + i * 6} ${90 - i * 3} ${25 + i * 4} ${20 + i * 4} 90 ${65 + i * 2} C${155 - i * 4} ${20 + i * 4} ${175 - i * 6} ${90 - i * 3} 90 ${143 - i * 6} Z`}
              />
            ),
          )}
        {game === "takes" &&
          // A spread of opinions: bars of different lengths around the middle.
          Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={`M${90 - [14, 32, 52, 66, 72, 62, 46, 28, 12][i]} ${40 + i * 12} H${90 + [20, 38, 54, 64, 70, 58, 40, 24, 10][i]}`}
            />
          ))}
        {game === "meld" &&
          // Squares turning toward one another until they overlap.
          Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={34 + i * 6}
              y={34 + i * 6}
              width={112 - i * 12}
              height={112 - i * 12}
              rx={6}
              transform={`rotate(${i * 9} 90 90)`}
            />
          ))}
        {game === "whosaid" &&
          // Speech bubbles, one inside the next.
          Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={`M${30 + i * 8} ${40 + i * 6} H${150 - i * 8} V${112 - i * 4} H${80 - i * 3} L${52 + i * 3} ${142 - i * 2} V${112 - i * 4} H${30 + i * 8} Z`}
            />
          ))}
        {game === "rank" &&
          // A staircase, first place on the right.
          Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={`M${24 + i * 14} 150 V${150 - (i + 1) * 12}`}
            />
          ))}
        {game === "bothsides" &&
          Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <circle cx={66 + i * 1.6} cy="90" r={54 - i * 5.4} />
              <circle cx={114 - i * 1.6} cy="90" r={54 - i * 5.4} />
            </g>
          ))}
        {game === "truth" &&
          Array.from({ length: 13 }, (_, i) => (
            <ellipse
              key={i}
              cx="90"
              cy="90"
              rx={23 + i * 3.7}
              ry={68 - i * 2.3}
              transform={`rotate(${i * 13.85} 90 90)`}
            />
          ))}
        {game === "never" &&
          Array.from({ length: 13 }, (_, i) => (
            <ellipse
              key={i}
              cx={70 + i * 3.2}
              cy="90"
              rx={25 + i * 2.4}
              ry={68 - i * 1.7}
              transform="rotate(-22 90 90)"
            />
          ))}
        {game === "likely" &&
          Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={35 + i * 4.3}
              y={35 + i * 4.3}
              width={110 - i * 8.6}
              height={110 - i * 8.6}
              rx={19 - i}
              transform={`rotate(${i * 8} 90 90)`}
            />
          ))}
        {game === "rather" &&
          Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d={`M${28 + i * 4} 90a${62 - i * 4} ${62 - i * 4} 0 0 1 ${124 - i * 8} 0M${28 + i * 4} 96a${62 - i * 4} ${62 - i * 4} 0 0 0 ${124 - i * 8} 0`}
            />
          ))}
      </g>
    </svg>
  );
}

const titles: Record<GameId, React.ReactNode> = {
  lies: (
    <>
      Two truths.
      <br />
      <em>One lie.</em>
    </>
  ),
  knowme: (
    <>
      Know me
      <br />
      <em>that well?</em>
    </>
  ),
  together: (
    <>
      We belong
      <br />
      <em>together.</em>
    </>
  ),
  bothsides: (
    <>
      Both
      <br />
      <em>sides.</em>
    </>
  ),
  takes: (
    <>
      Hot
      <br />
      <em>takes.</em>
    </>
  ),
  meld: (
    <>
      Mind
      <br />
      <em>meld.</em>
    </>
  ),
  whosaid: (
    <>
      Who
      <br />
      <em>said it?</em>
    </>
  ),
  rank: (
    <>
      Rank
      <br />
      <em>it.</em>
    </>
  ),
  truth: (
    <>
      Truth
      <br />
      <em>or dare.</em>
    </>
  ),
  never: (
    <>
      Never
      <br />
      have I <em>ever.</em>
    </>
  ),
  likely: (
    <>
      Most
      <br />
      <em>likely to.</em>
    </>
  ),
  rather: (
    <>
      Would
      <br />
      you <em>rather?</em>
    </>
  ),
};
const sampleQuestion = prompts.filter(
  (p) => p.kind === "truth" && p.heat === "bold" && !p.adult,
)[2].text;

export function PrintedCard({
  game,
  back = false,
}: {
  game: GameId;
  back?: boolean;
}) {
  return (
    <div
      className={`printed-card printed-${game} ${back ? "printed-reverse" : ""}`}
      aria-hidden={!back}
    >
      <FlameFrame game={game} />
      <div className="printed-top">
        <span>
          afterhours<span>.</span>
        </span>
        <ArrowUpRight size={15} />
      </div>
      {back ? (
        <>
          <span className="print-question-label">A LITTLE TRUTH</span>
          <p className="print-question">{sampleQuestion}</p>
          <span className="printed-foot">
            Your story. Your call. <RotateCw size={12} />
          </span>
        </>
      ) : (
        <>
          <span className="printed-name">{titles[game]}</span>
          <DeckInsignia game={game} />
          <div className="printed-foot">
            <span>18+</span>
          </div>
        </>
      )}
    </div>
  );
}

export function CardScene() {
  const reduced = useReducedMotion();
  const mx = useMotionValue(0),
    my = useMotionValue(0);
  const rotateY = useSpring(mx, { stiffness: 70, damping: 22 });
  const rotateX = useSpring(my, { stiffness: 70, damping: 22 });
  return (
    <div
      className="card-scene"
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left - r.width / 2) / r.width) * 7);
        my.set((-(e.clientY - r.top - r.height / 2) / r.height) * 7);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <div className="scene-light" />
      <div className="scene-orbit orbit-a" />
      <div className="scene-orbit orbit-b" />
      <div className="scene-floor" />
      <motion.div className="scene-hand" style={{ rotateX, rotateY }}>
        <motion.div
          className="scene-card scene-card-left"
          initial={{ opacity: 0, x: 40, rotate: -8 }}
          animate={{ opacity: 1, x: 0, rotate: -22 }}
          transition={{ duration: 1.3, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
        >
          <PrintedCard game="never" />
        </motion.div>
        <motion.div
          className="scene-card scene-card-right"
          initial={{ opacity: 0, x: -40, rotate: 8 }}
          animate={{ opacity: 1, x: 0, rotate: 18 }}
          transition={{ duration: 1.3, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <PrintedCard game="rather" />
        </motion.div>
        <motion.div
          className="scene-card scene-card-front"
          initial={{ opacity: 0, y: 65 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            animate={reduced ? {} : { y: [0, -10, 0], rotate: [-7, -5, -7] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          >
            <FlipCard
              width={286}
              height={390}
              radius={17}
              background="#ec9a77"
              color="#35221c"
              stiffness={70}
              damping={21}
              tiltMax={5}
              hoverScale={1.025}
              glareOpacity={0.1}
              ariaLabel="Flip the sample Truth or Dare card"
              front={<PrintedCard game="truth" />}
              back={<PrintedCard game="truth" back />}
            />
          </motion.div>
        </motion.div>
      </motion.div>
      <span className="scene-note">
        <CornerDownLeft size={30} strokeWidth={1.25} /> a little curious? flip
        it.
      </span>
      <div className="scene-dot dot-one" />
      <div className="scene-dot dot-two" />
    </div>
  );
}
