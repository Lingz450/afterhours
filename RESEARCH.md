# Research and component provenance

Research checked on 18 November 2026. Product name Afterhours is a working name, not a trademark clearance.

## React and animation

| Project           | Role in this app                                                                                                 | Source                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Motion            | View changes, card transitions, interactive feedback, chat drawer, message entrances                             | https://github.com/motiondivision/motion |
| React Bits        | Actual TypeScript source for Flip Card, Jelly Radio, Glide Select, Swipe Toast, Slosh Gauge, Magnet, Click Spark, Code Slots | https://github.com/DavidHDev/react-bits  |
| shadcn/ui + Radix | Dialogs, switches, button, tooltip; focus management, keyboard dismissal, accessible primitives                  | https://github.com/shadcn-ui/ui          |
| Animate UI        | Researched as a compatible Motion/shadcn component source; no source copied into this build                      | https://github.com/imskyleen/animate-ui  |
| Socket.IO         | Live rooms, text messages, binary voice notes, presence, typing, host card broadcasts                            | https://socket.io/docs/v4/               |

React Bits upstream commit: `d01aa914dcbe76da8b2923ebf872b5c8b1066e4c`.

React Bits micro catalogue: https://reactbits.dev/c/micro

[Code Slots](https://reactbits.dev/c/micro/code-slots) is vendored from the same pinned revision (`src/ts-default/Micro/CodeSlots`). Afterhours replaces Hugeicons with Lucide, retains a native input value for accessibility and mobile autofill, adds external label/helper associations, supports full-selection replacement and whole-code paste, and softens the landing motion. Server acceptance controls success, for both verification and password recovery. No new component package or icon dependency was required.

Components were adapted to this game's palette, softer motion timings, existing Lucide icon set, keyboard handling, and reduced-motion behavior. React Bits is licensed under MIT plus the Commons Clause; it can be used within this product, but the components must not be sold as a separate component library. The full upstream license is in `licenses/react-bits.md`. The shadcn license is in `licenses/shadcn-ui.md`.

## Game selection

- Cold Ones house party guide: https://www.coldones.net/house-party-games/
- Truth or Dare Go: https://truthordarego.com/
- PsyCat's first-party game catalogue: https://psycatgames.com/games/
- Guessy's first-party multi-game catalogue: https://bestpartygames.app/en/

Most Likely To and Would You Rather were chosen because they appear alongside Truth or Dare and Never Have I Ever in existing party game catalogues and work well in short, conversational rounds. This is not a claim that verified audience data ranks them as the world's two most played adult games.

## Question direction

- The Skin Deep, on meaningful conversations: https://explore.theskindeep.com/the-art-of-asking-better-questions-how-to-spark-deeper-connections-in-any-relationship/
- We're Not Really Strangers, on conversation-led games: https://www.werenotreallystrangers.com/
- Truth or Dare Challenge, deep question categories: https://www.truthordarechallenge.com/deep-truth-questions/
- PsyCat, party prompt categories: https://psycatgames.com/magazine/party-games/truth-or-dare/

These informed topic selection and pacing. The app contains 2,620 original cards, including 1,165 marked for Go deeper and 1,600 adult-first cards (overlapping groups). After dark prioritizes adult cards. Question collections and commercial decks were not scraped or reproduced. The supplied Google redirect could not be resolved. No prompt-generation service runs at play time.

### Additional 1,000-card collection — 18 November 2026

- [Gottman: emotional intimacy questions](https://www.gottman.com/blog/75-insightful-questions-to-deepen-emotional-intimacy/): topic research on connection and attentive conversation.
- [Gottman: emotional safety at a distance](https://www.gottman.com/blog/emotional-safety-in-long-distance-relationships/): topic research for geographically separated players.
- [love is respect: physical boundaries](https://www.loveisrespect.org/resources/physical-boundaries/): topic research on clear, respectful communication and changing comfort levels.
- [PsyCat: couples party games](https://psycatgames.com/magazine/party-games/couples-party-games/): research on familiar game formats for two people.

These sources guided categories, not individual wording. The new collection contains 200 fixed cards per kind across truth, dare, never, likely, and rather, with 750 After dark and 250 Bold cards. A subset of 375 uses Go deeper. Sexual topics are non-graphic conversations about comfort, expectations, wellbeing, and boundaries. All challenges can be answered or performed within the room through text or voice.

The entire 2,620-card catalogue passes normalized-text and ID uniqueness checks, option and length validation, and existing no-repeat/history tests. A same-kind token-similarity review compared each new card with earlier cards, ignoring common prompt framing; no pairs reached a 0.72 Jaccard score. This is a wording-similarity screen, not proof that every possible interpretation or topic is semantically different. Counts and metadata are covered by catalogue tests. Additive seeding preserves prior card IDs and played history.

## Browser audio

- MediaRecorder: https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder
- Microphone permission and secure contexts: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia

Recording is user initiated, capped at 60 seconds, supports preview and discard, and releases microphone tracks when stopped, cancelled, or unmounted. Incoming notes never autoplay.
