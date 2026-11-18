import type { Kind, Prompt } from "./prompts";
import truth from "./late-night/truth";
import dare from "./late-night/dare";
import never from "./late-night/never";
import likely from "./late-night/likely";
import rather from "./late-night/rather";

// 1,000 fixed, individually written cards. No combinatorial text generation.
// Each collection has 150 After dark cards and 50 lighter Bold cards.
// The last 50 After dark and last 25 Bold cards are opt-in Go deeper cards.
const collections: [Kind, string][] = [
  ["truth", truth],
  ["dare", dare],
  ["never", never],
  ["likely", likely],
  ["rather", rather],
];

export const morePrompts: Prompt[] = collections.flatMap(([kind, text]) =>
  text
    .trim()
    .split("\n")
    .map((raw, index) => {
      const line = raw.trim();
      const options =
        kind === "rather" ? (line.split("|") as [string, string]) : undefined;
      return {
        id: `late-20261118-${kind}-${String(index + 1).padStart(3, "0")}`,
        kind,
        heat: index < 150 ? "afterdark" : "bold",
        adult: index < 150,
        deep: (index >= 100 && index < 150) || index >= 175,
        text:
          kind === "rather"
            ? "Would you rather…"
            : kind === "never"
              ? `Never have I ever ${line}`
              : kind === "likely"
                ? `Who is most likely to ${line}?`
                : line,
        ...(options ? { options } : {}),
      };
    }),
);
