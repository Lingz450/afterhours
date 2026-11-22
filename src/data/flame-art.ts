// Flame colours and wisp shapes for each deck. Shared by the on-screen
// FlameFrame and the shareable card image so both draw the same flame.
export const flamePalettes = {
  lies: ["#ffb227", "#ffe9a8"],
  knowme: ["#46b8ff", "#cdeeff"],
  together: ["#ff7a7a", "#ffe0c8"],
  bothsides: ["#3ee08f", "#d9ffe9"],
  truth: ["#ff804b", "#ffdc97"],
  never: ["#b287ff", "#e7c8ff"],
  likely: ["#bcf56c", "#f5ffc2"],
  rather: ["#ff70aa", "#87dfff"],
  takes: ["#ff5a3c", "#ffd0a8"],
  meld: ["#7b8cff", "#d9deff"],
  whosaid: ["#e36bff", "#f6d2ff"],
  rank: ["#35e0a8", "#d4fff0"],
} as const;
export const flameWisps = {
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
