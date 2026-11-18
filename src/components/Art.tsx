import type { GameId } from "../data/prompts";

export function CardsIcon({
  size = 20,
  ...props
}: React.SVGProps<SVGSVGElement> & { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="m7.4 5.2-2.7.7a2 2 0 0 0-1.4 2.4l3 11.1a2 2 0 0 0 2.4 1.4l3.5-.9" />
      <rect
        x="9"
        y="2.8"
        width="11"
        height="15.5"
        rx="2.3"
        transform="rotate(8 14.5 10.5)"
      />
      <path
        d="m14.6 8-2.3 3 1.8 3.1 2.4-2.9Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

export function Star({
  className = "",
  ...props
}: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M50 0 60 32 85 15 68 40 100 50 68 60 85 85 60 68 50 100 40 68 15 85 32 60 0 50 32 40 15 15 40 32Z" />
    </svg>
  );
}

export function DeckArt({
  game,
  className = "",
}: {
  game: GameId;
  className?: string;
}) {
  const common = {
    className: `deck-art ${className}`,
    viewBox: "0 0 200 180",
    fill: "none",
    "aria-hidden": true as const,
  };
  if (game === "truth")
    return (
      <svg {...common}>
        <path
          d="m94 8 13 31 29-15-4 33 34 5-22 25 23 24-34 7 6 32-31-13-12 31-17-28-28 18 1-33-34-2 19-27-25-21 33-11-9-31 32 9Z"
          fill="currentColor"
        />
        <ellipse
          cx="79"
          cy="80"
          rx="10"
          ry="17"
          fill="#f48b6d"
          transform="rotate(-12 79 80)"
        />
        <ellipse
          cx="112"
          cy="73"
          rx="10"
          ry="17"
          fill="#f48b6d"
          transform="rotate(-12 112 73)"
        />
        <path
          d="M81 112q21 12 36-7"
          stroke="#f48b6d"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="m172 17 4 11 12 4-12 4-4 12-4-12-12-4 12-4Z"
          fill="currentColor"
        />
      </svg>
    );
  if (game === "never")
    return (
      <svg {...common}>
        <path
          d="M34 115C8 74 40 24 75 41c6-39 63-38 70 2 36-9 59 37 31 60 25 36-17 69-47 46-23 32-62 16-63-9-21 12-37-3-32-25Z"
          fill="currentColor"
        />
        <path
          d="m74 75 15 9-14 8m42-21 16 7-15 10"
          stroke="#c0aff2"
          strokeWidth="7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M91 116q13 11 26-3"
          stroke="#c0aff2"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="m20 22 3 9 10 3-10 3-3 10-3-10-10-3 10-3Z"
          fill="currentColor"
        />
      </svg>
    );
  if (game === "likely")
    return (
      <svg {...common}>
        <path
          d="M71 137 46 94c-11-17 7-27 17-14l10 14-9-54c-3-18 17-20 20-3l9 40 2-55c1-17 20-15 20 0l1 55 11-40c5-15 22-9 18 6l-8 43 10-18c8-15 25-4 17 10l-16 42c-14 40-55 56-77 17Z"
          fill="currentColor"
        />
        <path
          d="m21 42 14 8m6-29 8 14m115 8 13-7"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M95 114q13 6 21-7"
          stroke="#d4e895"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </svg>
    );
  return (
    <svg {...common}>
      <path
        d="M27 64c0-25 31-38 48-18l23 26-37 45-24-27c-7-9-10-17-10-26Z"
        fill="currentColor"
      />
      <path
        d="M111 66c7-31 48-39 61-10 9 23-3 43-20 59l-41 31-31-29 31-51Z"
        fill="currentColor"
      />
      <path
        d="m74 36 29 30-25 26 23 26-14 20"
        stroke="#f0adc2"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="m167 14 4 11 12 4-12 4-4 12-4-12-12-4 12-4Z"
        fill="currentColor"
      />
    </svg>
  );
}
