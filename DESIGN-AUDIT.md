# Landing review — 18 November 2026

The landing page was reviewed with two upstream design tools, installed as Codex skills rather than shipped as application dependencies:

| Tool | GitHub stars when checked | Installed revision | Use |
| --- | ---: | --- | --- |
| [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 151,253 | `ed766d3bf62f32c8d27762ad49abdc3a4744c84f` | Readability, hierarchy, mobile usability guidance |
| [Impeccable](https://github.com/pbakaus/impeccable) | 112,750 | `d41d9860b0094dcb68030657da63461212835aaa` | Mechanical source scan and manual technical design audit, version 4.9.2 |

Pro Max had the most stars among the design-focused repositories compared. Larger general skill collections are not dedicated design detectors. Star counts change; stars alone do not establish quality.

Impeccable's `detect --json --changed` scan returned no source findings. This is a narrow mechanical result, not proof that a design is original, attractive, or free of every AI pattern. No universal AI-content classifier is claimed. This was a technical audit with manual refinement, not Impeccable's formal independent-agent critique workflow. Automatic editor hooks were not enabled; the scan was invoked manually.

## Findings addressed

- Repeated numbered kickers and italic endings made different sections feel formulaic. Removed the kickers and secondary italic emphasis; reserved the editorial accent for the hero and printed-card artwork.
- Display tracking was too tight and supporting copy too small. Loosened tracking, limited the main display size, raised body copy to 16px, and enlarged deck descriptions and explanatory notes.
- The invitation needed to explain the product sooner. The hero now identifies four party games for grown-ups and gives a direct start action.
- Decorative arrow/play glyphs lacked consistency. Replaced them with Lucide SVG icons. Removed procedural grain while retaining light and layered paper edges.
- Narrow headers could clip action buttons. Adjusted spacing and target sizes, with viewport-bound regression coverage. Closing-section artwork now stays inside its section, also covered by a layout assertion.

## Evidence

Local production compilation and lint passed. Browser review at 320, 390, 768 and 1440px found no horizontal page overflow, no JavaScript errors, and no serious/critical WCAG A/AA axe findings. Screenshots were visually inspected; automated accessibility results do not replace physical-device or assistive-technology testing.

The test suite also exercises keyboard card flipping, changing sample questions/categories, starting a game, profiles, room isolation, voice-note delivery, and five phone/tablet gameplay/chat viewports. See the release PR and CI run for the final test results. The runtime backend and prompt catalog are unchanged by this landing redesign.

Reference provenance and access limitations are recorded in [LANDING-RESEARCH.md](LANDING-RESEARCH.md).

## Header follow-up

At the user's request, the remaining decorative top/bottom slogan strips, collection ticker, card slogans, generic modal kicker, profile caption and summary kicker were removed. The header now separates game navigation, a clear play action, profile access and a compact responsive menu. Existing React Bits Magnet adds restrained pointer response, with Motion handling the shared navigation underline. Menu focus, Escape dismissal, both play entry points, responsive bounds and reduced-motion behavior are covered by browser checks. Four viewport reviews found no serious/critical axe violations or horizontal overflow; the manual detector scan returned zero findings.

## Verification and online room follow-up

The oversized, vertically stacked setup was replaced with illustrated deck choices beside compact settings on desktop, stacking at phone widths. The waiting room now groups the private invitation, real account roster, and start readiness. Existing account membership and server-controlled start/answer rules remain authoritative.

React Bits Code Slots replaces the plain verification field, including password recovery. Digits land softly, the active slot is visible, invalid codes drain, and the success wash follows the server response. A real labeled native input supports numeric keyboards, autofill, paste, full-selection replacement, and arrow/backspace editing. Reduced-motion preferences disable the moving effects.

Browser review covered setup, waiting, and verification at 320, 390, 768, and 1440px: no horizontal overflow, no page errors in the authenticated room screens, and no serious/critical WCAG A/AA axe findings. Development rooms used reserved QA accounts; verification presentation used intercepted auth responses. These checks do not send real emails or establish physical-device autofill support. Invitation values are masked in saved screenshots.
