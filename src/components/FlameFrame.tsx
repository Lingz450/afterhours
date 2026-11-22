import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { GameId } from "../data/prompts";
import { flamePalettes, flameWisps } from "../data/flame-art";
import "../flames.css";

/** Decorative SVG light, with a different line language for each deck. */
export function FlameFrame({
  game = "truth",
  palette,
}: {
  game?: GameId;
  /** Overrides the deck's colours, for a card whose own colour fights them. */
  palette?: readonly [string, string];
}) {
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
  const [primary, secondary] = palette ?? flamePalettes[game];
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
      {flameWisps[
        game in flameWisps ? (game as keyof typeof flameWisps) : "rather"
      ].map(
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
