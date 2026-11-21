import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { GameId } from "../data/prompts";
import "../flames.css";

const palettes = {
  lies: ["#d9a65d", "#fce2af"],
  knowme: ["#7db9cc", "#c5ece8"],
  together: ["#c48c83", "#f2d4b0"],
  bothsides: ["#86b883", "#dcefc9"],
  truth: ["#ff804b", "#ffdc97"],
  never: ["#b287ff", "#e7c8ff"],
  likely: ["#bcf56c", "#f5ffc2"],
  rather: ["#ff70aa", "#87dfff"],
} as const;
const wisps = {
  truth: [
    "M8 310C30 290-4 278 15 257C12 280 38 283 12 320",
    "M292 100C270 77 308 63 284 38C293 63 265 66 292 112",
    "M60 392C75 367 88 400 103 379C83 387 85 360 62 392",
    "M198 8C215 33 230-3 247 20C225 10 222 42 198 8",
  ],
  never: [
    "M8 282C40 268-4 246 17 226C43 252 7 265 8 282",
    "M292 148C262 137 308 111 282 94C264 119 297 124 292 148",
    "M111 392C127 360 153 409 170 379C143 367 147 394 111 392",
    "M114 8C133 35 160-10 174 21C147 36 149 9 114 8",
  ],
  likely: [
    "M8 290L22 273L10 263L25 244L8 259",
    "M292 111L276 94L289 80L274 65L292 87",
    "M73 392L91 376L104 387L122 371L105 392",
    "M195 8L212 25L223 12L242 27L225 8",
  ],
  rather: [
    "M8 319C37 294-6 274 27 247C8 276 47 300 8 319",
    "M292 159C263 134 307 108 273 82C292 115 253 139 292 159",
    "M66 392C93 361 115 408 143 373C114 390 91 350 66 392",
    "M154 8C178 36 204-10 232 26C199 7 174 46 154 8",
  ],
};

/** Decorative SVG light, with a different line language for each deck. */
export function FlameFrame({ game = "truth" }: { game?: GameId }) {
  const id = useId();
  const frame = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "80px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const [primary, secondary] = palettes[game];
  return (
    <span
      ref={frame}
      data-active={active}
      className={`flame-frame flame-${game}`}
      aria-hidden="true"
      style={
        {
          "--flame-primary": primary,
          "--flame-secondary": secondary,
        } as CSSProperties
      }
    >
      <svg className="flame-outline" fill="none" focusable="false">
        <defs>
          <linearGradient id={id} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop stopColor={primary} />
            <stop offset=".5" stopColor={secondary} />
            <stop offset="1" stopColor={primary} />
          </linearGradient>
        </defs>
        <rect
          className="flame-edge-soft"
          x="3"
          y="3"
          rx="17"
          stroke={primary}
        />
        <rect
          className="flame-edge-base"
          x="3"
          y="3"
          rx="17"
          stroke={`url(#${id})`}
        />
        <rect
          className="flame-edge-runner"
          x="3"
          y="3"
          rx="17"
          pathLength="100"
          stroke={`url(#${id})`}
        />
        <circle
          className="flame-ember ember-one"
          cx="4%"
          cy="39%"
          r="1.8"
          fill={secondary}
        />
        <circle
          className="flame-ember ember-two"
          cx="96%"
          cy="67%"
          r="1.4"
          fill={primary}
        />
      </svg>
      {wisps[game in wisps ? (game as keyof typeof wisps) : "rather"].map(
        (d, i) => (
          <svg
            key={d}
            className={`flame-side flame-side-${i}`}
            viewBox={
              [
                "0 220 48 110",
                "252 30 48 140",
                "50 355 130 50",
                "105 0 145 50",
              ][i]
            }
            fill="none"
            focusable="false"
          >
            <g className={`flame-wisp flame-wisp-${i}`}>
              <path className="flame-wisp-glow" d={d} stroke={primary} />
              <path d={d} stroke={secondary} strokeWidth="1.15" />
            </g>
          </svg>
        ),
      )}
    </span>
  );
}
