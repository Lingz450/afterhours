# Research and component provenance

## User-supplied adult adaptations — 19 November 2026

The user supplied sexual truth/dare lists in the chat and a pasted-text attachment, then asked for simpler wording and equivalent material in the other three games. The new 200-card pack adapts those supplied topics into 40 truths, 40 text/voice dares, 40 Never Have I Ever statements, 40 Most Likely To questions, and 40 Would You Rather choices. This is a transformation of provided material, not a claim that the source questions were written originally for Afterhours or newly collected from websites.

The pack retains the supplied adult subject matter without adding new sexual acts or descriptive detail. Strangers, relatives, involuntary exposure, public posting, unsafe physical challenges, and required intimate media are not part of the room dares. Questions about history are framed around adult experiences. Dares use conversation within the room.

All 200 have After dark/adult/deep/spicy flags. The spicy flag makes the supplied pack eligible with either Go deeper setting and gives it priority before the lighter adult pool; both participants' played-card history is still enforced. Migration 008 constrains the flag to adult After dark cards. The catalogue now has 3,020 cards, 1,900 adult and 1,415 deep, with 200 in the priority pack. The separately prepared 500-question non-graphic review document is outside the app repository and was not installed.

## Plain-English wording pass — 19 November 2026

Reworded 867 existing cards across truth, dare, never, likely, and rather. The catalogue remains 2,820 cards with the same IDs and category/adult/deep flags. The pass replaces abstract relationship terms, formal acting/writing instructions, and unnecessarily wordy phrasing with direct questions and everyday language. See [QUESTION-STYLE.md](QUESTION-STYLE.md).

Tone/topic references reviewed: [Cosmopolitan truth or dare](https://www.cosmopolitan.com/relationships/a3120/truth-or-dare-game/), [Never Have I Ever](https://www.cosmopolitan.com/lifestyle/a64057930/never-have-i-ever-questions/), [Would You Rather](https://www.cosmopolitan.com/lifestyle/a64128614/would-you-rather-questions/), and [Most Likely To](https://www.cosmopolitan.com/uk/entertainment/a36801028/most-likely-to-questions-dirty-funny/). The takeaway is conversational questions with distinct playful, romantic, and personal topics. No question collection was copied into the app or closely paraphrased; the edits are to Afterhours' own existing cards.

The seed now synchronizes wording on existing system card IDs so the online database receives the same edit as the browser catalogue. Catalogue verification checks unchanged IDs/flags, valid two-choice options, no duplicate normalized wording, and no collision with another old card's fingerprint during synchronization. Development seeding is checked twice for idempotence.

Research checked on 18 November 2026. Product name Afterhours is a working name, not a trademark clearance.

## React and animation

| Project           | Role in this app                                                                                                             | Source                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Motion            | View changes, card transitions, interactive feedback, chat drawer, message entrances                                         | https://github.com/motiondivision/motion |
| React Bits        | Actual TypeScript source for Flip Card, Jelly Radio, Glide Select, Swipe Toast, Slosh Gauge, Magnet, Click Spark, Code Slots | https://github.com/DavidHDev/react-bits  |
| shadcn/ui + Radix | Dialogs, switches, button, tooltip; focus management, keyboard dismissal, accessible primitives                              | https://github.com/shadcn-ui/ui          |
| Animate UI        | Researched as a compatible Motion/shadcn component source; no source copied into this build                                  | https://github.com/imskyleen/animate-ui  |
| Socket.IO         | Live rooms, text messages, binary voice notes, presence, typing, host card broadcasts                                        | https://socket.io/docs/v4/               |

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

These informed topic selection and pacing. The app contains 2,820 original cards, including 1,215 marked for Go deeper and 1,700 adult-first cards (overlapping groups). After dark prioritizes adult cards. Question collections and commercial decks were not scraped or reproduced. The supplied Google redirect could not be resolved. No prompt-generation service runs at play time.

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

## Nigerian cards, message replies, and voice uploads — 19 November 2026

The release adds 200 original Nigerian cards, 40 per kind, covering everyday life, dating, family introductions, local food, owambes, and diaspora relationships. There are 100 After dark and 100 Bold cards; 50 are opt-in Go deeper. They make no demographic or tribal generalizations and do not require transfers, outside contacts, or physical contact. Existing IDs and played-card history remain intact.

Messages and voice notes support direct replies, server-created quote snapshots, and mentions resolved to actual room account IDs. Replies cannot quote another room, and client-supplied author/quote text is not trusted. Card replies also retain their round context.

Voice recording follows browser-supported formats, preferring AAC/MP4 where supported and retaining Opus fallbacks. Optional bitrate settings are retried without those options when rejected. The server normalizes codec parameters instead of rejecting valid extended MIME strings. See [MDN MediaRecorder.mimeType](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder/mimeType) and [WebKit MediaRecorder](https://webkit.org/blog/11353/). No audio transcoding service or claim of universal codec support is made.

Migration 007 adds private upload headers and chunks with row-level security, runtime grants, ownership checks, inactivity expiry, and cascade cleanup. A 5 MB synthetic-byte transport test checks upload resumption, duplicate chunks/final sends, ownership, completed-upload cleanup, and byte-for-byte bounded downloads. A separate two-browser test records playable browser audio through a fake microphone, simulates a failed send, retries the same preview, plays the received note, replies to text and voice, tags the other account, and verifies persistence after reload. This does not replace physical iPhone/Android verification.

Rules, chat, settings, and saved-card surfaces now use warm ink, cream, and copper. Eight reviews of rules/chat at 320, 390, 768, and 1440px found no horizontal overflow, page errors, or serious/critical WCAG A/AA axe findings. A mobile heading now reserves room for the close button.
