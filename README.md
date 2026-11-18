# Afterhours

[Play Afterhours](https://afterhours-five-rose.vercel.app) · [Private GitHub repository](https://github.com/Lingz450/afterhours)

A working adult party-card game built with React and TypeScript. Four decks, 1,620 original cards, player profiles, soft motion, shared-device voting, Neon persistence, and integrated text and voice-note chat.

![Actual Afterhours desktop preview](public/preview.png)

## Run locally

Requires Node.js 22.18+.

```sh
npm install
npm run dev
```

Open **http://127.0.0.1:5173/**. The Vite development server also runs the Socket.IO room server; no second command or credentials are needed.

For the production build, including chat:

```sh
npm run build
npm start
```

Open **http://127.0.0.1:3000/**. `PORT` and `HOST` configure the listener. Production chat requires Neon: copy `.env.example` to `.env`, supply server-only database credentials, migrate, and seed. Development chat also works without credentials through the local Socket.IO transport. `npm run preview` serves only the frontend.

## Play

- Truth or Dare, Never Have I Ever, Most Likely To, Would You Rather, or a mixed deck.
- Add 2–12 players. Most Likely To requires 3; two-person mixed games exclude that deck.
- Choose Chill, Bold, or After dark. Each intensity also includes gentler cards for pacing.
- **Go deeper** draws from 790 reflection and intimacy prompts about friendship, identity, ambition, trust, sex, and relationships. After dark prioritizes 850 adults-only cards about attraction, dating, sex, desire, and compatibility; Chill excludes that pack. Cards remain conversational and non-graphic. After dark is the default for new configurations. IDs and normalized text are unique; played cards do not repeat until history is deliberately reset.
- Choose 8, 16, or 24 rounds. An optional 30-second dare timer is manually started and can be paused.
- Pass any card without a penalty.
- Shared-device votes remain concealed until everyone has voted or abstained. Only aggregate results are displayed.
- Save favourite cards and write custom ones. Played-card history is remembered in this browser across games and refreshes. Exhausted packs do not silently recycle. Resetting history is an explicit choice in settings.

## Profiles and Neon

Use **Your profile** in the header, or open it through settings, to choose a name, one of six original avatar faces, a colour, and a short bio. Room presence and messages carry that avatar. Profile edits and played-card history sync to Neon when configured, with a local copy available during outages.

Neon project: `Afterhours` (`flat-surf-43828380`), AWS Frankfurt. Development branch: `br-polished-resonance-b9xf2blz`. Production branch: `br-empty-leaf-b90n9e7k`, created from empty main and separately migrated/seeded. Unrelated projects and main are unchanged. Production uses a restricted runtime role with no schema or role creation privileges. Migrations run separately with the administrative direct connection.

The server holds the database URL. Browser identity uses an opaque, random HttpOnly SameSite cookie; only a hash is stored in the credentials table. Profile and history routes resolve the owner from that cookie, validate input, and reject unrelated origins. This is an anonymous browser profile, not an email/password account or cross-device sign-in. Never expose `.env` or give a database connection string a `VITE_` prefix.

```sh
npm run db:migrate
npm run db:seed
```

Those commands require the server-only connection values shown in `.env.example`. Migrations use the direct connection; runtime requests use the pooler. Optional cloud checks skip when Neon is absent. Administrative provisioning is documented in `database/README.md`.

**“What happens afterhours stays afterhours.”** is a shared house rule, followed by “Keep the stories in the room. Ask before sharing.” It does not claim screenshots are technically blocked.

## Chat and voice notes

Open **Chat & voice** during a game. On wide screens it docks beside the table; on phones and tablets it opens as a soft sheet. Messages acknowledge delivery, show typing and presence, and can quote the current card. Drafts survive closing the panel. The composer grows with text and has no native scrollbar or resize grip. An empty conversation does not scroll.

**Invite your people** copies a room link. Open it in a second browser or private window to try the actual realtime conversation. Guests choose their own name, see the host's public card, and can send text or voice notes. The host controls card progression and the original pass-the-phone vote flow. Remote voting, accounts, and a public matchmaking service are not implemented.

A `127.0.0.1` or `localhost` link works only on the same computer. The public Vercel HTTPS link supports other devices. Recording requires microphone permission and localhost or HTTPS. Permissions are requested only when the microphone button is pressed.

Voice notes support record, stop, preview, discard, send, playback, and seeking. Notes are capped at 60 seconds and 2 MB. Recording tracks release on stop, cancel, and unmount. Production uses authenticated short HTTP requests with a shared PostgreSQL room store; active tabs poll about every 1.6 seconds, background tabs every 5 seconds. Audio downloads once per note per connection, rather than on every poll. Development uses Socket.IO.

Rooms keep at most 120 messages and 16 MB of audio. Rooms become inaccessible after 30 minutes without activity or four hours from creation. A daily authenticated Vercel cron deletes expired rows and audio. Voice bytes are private database rows, with membership checks on download. Invite links grant room access; separate hashed host and member capabilities protect card control and message identity. This is not end-to-end encryption or account-based login.

## Deploy

The private repository is `Lingz450/afterhours`. `vercel.json` configures Vite assets, the Express API function, Frankfurt hosting, security headers, and expiry cleanup. Set sensitive `DATABASE_URL` and `CRON_SECRET` variables in Vercel's production environment; the administrative connection is never needed by the deployed app. Deploy with `vercel deploy --prod` from the linked project. Do not deploy using the database owner role.

GitHub Actions runs lint, production compilation, and browser/game checks. Database integration tests skip without credentials. Vercel's Git integration needs access to the private repository before automatic Git-triggered deployments can run; the initial release uses the authenticated CLI from the merged commit.

## Design and motion

The landing page pairs ink black and warm ivory with copper, muted plum and sage. Original patterned card objects, paper edges, soft pointer tilt, an interactive question preview, and a side-chat illustration give it an editorial direction. Manrope, DM Sans, and Instrument Serif italic are bundled locally. The game retains its familiar charcoal and coloured-card interface. See [LANDING-RESEARCH.md](LANDING-RESEARCH.md) for the first-party references inspected in Chrome and the original implementation choices.

Seven React Bits components are vendored with licenses; five are from the requested micro-interaction catalogue. Motion powers page and room transitions. shadcn/Radix supplies accessible dialogs and switches. [DESIGN-AUDIT.md](DESIGN-AUDIT.md) records the installed design-review tools, manual refinements, and the limits of the automated scan.

The floating header uses React Bits Magnet on the logo and play button, a Motion navigation underline, and a softly animated Radix menu. Navigation, saved cards, sound, and settings remain accessible on small screens. Decorative slogan strips and generic modal kickers have been removed across the landing page, cards, profile and summary surfaces. Functional labels, game instructions, and age/room information remain.

Dialog openings settle over 680 ms, with a gradually faded backdrop and staggered rule content. Closing, menus, cards, and chat use matching gentle timings. Device reduced-motion settings suppress these effects. Form scroll areas sit inside clipped rounded frames with a light inset scrollbar; the close control scrolls with the header. Edges and keyboard focus use neutral colours rather than purple outlines.

## Checks

Initial launch verification: all 32 local checks and all eight live-site checks passed on 18 November 2026. Live checks covered profile persistence, five phone/tablet viewport sizes, room authorization/isolation, and two-browser text and recorded voice playback. The launch PR and merged main CI runs passed. Production dependency audit: zero vulnerabilities.

Landing redesign verification: all 33 local tests passed, followed by six passing targeted checks after the final layout correction. Production compilation and lint passed. Four viewport accessibility/overflow reviews and the manually invoked Impeccable source scan are documented in [DESIGN-AUDIT.md](DESIGN-AUDIT.md).

```sh
npm run lint
npm test
npm run build
npm audit --omit=dev
```

The test suite covers card uniqueness, exhaustion, adult/deep filters, mixed mode, voting, persisted progress, two-client room isolation, host authorization, voice delivery and playback, accessibility, reduced motion, modal scrolling, the growing composer, profiles, Neon authorization, and the landing page's keyboard card flip and question preview. Responsive flows cover 320×568, 390×844, 768×1024, 1024×768, and 844×390. These are browser viewport checks; physical iOS/Android devices were not available. Browser audio checks use a fake microphone. Set `AFTERHOURS_TEST_URL` to test a deployed production build.

Production dependencies currently pass `npm audit --omit=dev`. The full development dependency audit reports an upstream `picomatch` advisory through the current Vite toolchain; no patched current `picomatch` release was available during this build. The dev server binds to loopback by default.

See [RESEARCH.md](./RESEARCH.md) for verified sources and component provenance. Sources informed categories and interaction choices; published question lists and commercial card decks were not reproduced.
