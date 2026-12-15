# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: beginners to the gym. New or returning gym-goers who feel unsure in a room full of unfamiliar machines, don't know what to do, and can't or won't pay for a personal trainer. Typical persona: John, 18, no tracker experience, using the app on his phone at the gym between sets. Success for them is walking in with a plan, knowing how to do each exercise, and still training after the first few months.

Secondary: regular gym-goers who have never used a tracker because existing apps feel like spreadsheets.

Not targeted: experienced lifters happy with Hevy or Strong. When needs conflict, beginners decide.

## Product Purpose

RepRoute turns a gym workout into a short game level. Each workout becomes a cozy pixel-art room seen from above, with machines laid out in workout order, an entrance door at one end and a finish line (the Garderobe) at the other. The user's avatar, Buddy, walks from machine to machine; at each one the user logs sets in a tap or two and can watch a how-to animation. Crossing the finish line ends the session with XP, a level, a few questions about how it felt, and kind feedback.

Between workouts Buddy lives on the Dashboard, happy when the user is on track and gently sad after a fully missed week. The point is a reason to come back that feels good rather than like homework. Success for the school prototype: one user can go through the whole journey (account, Buddy, goal, equipment, build or generate a workout, walk the room, log sets, finish, feedback, XP, progress). For a later launch, the targets are 30-day retention well above the category's 3-4% and most users keeping their weekly goal in most weeks.

## Positioning

The workout is a room you walk through, laid out from the workout itself rather than a floor plan, so it works in any gym. No tracker found lays out a single session as a space the avatar moves through. The category itself (workout tracking) is not new; what is new is a friendlier, playful form of something people already pay for.

## Operating Context

Used on a phone in the gym, often one-handed and between sets, sometimes with no signal; also at home on the sofa for progress review. Norwegian users, Norwegian bokmål UI only. Logging free; one planned Premium package (AI-built workouts plus avatar and room cosmetics) is shown as a mock-up only in the prototype. Course context: IBE160 Programmering med KI, Høgskolen i Molde, autumn 2026, group G142.

## Capabilities and Constraints

- Mobile-first responsive web app, usable on tablet and desktop; installable PWA (Next.js frontend, Dexie/IndexedDB local-first with sync, Serwist service worker).
- Offline: onboarding, starting a workout, logging, editing and deleting sets, and finishing a session with XP and level all work without a connection and sync later. Offline is shown by a small indicator, never a blocking banner.
- UI language is Norwegian bokmål only; chosen fonts must render æ, ø and å.
- Core terms are defined in the PRD glossary and used exactly: Buddy (avatar), Gym Room (UI: "treningsrommet"), Machine Station, Garderobe (finish line), Session, Workout, Split, Plan, Weekly Goal, Reality Check, Level, XP.
- Avatar mood follows the user's own weekly goal and only turns sad after a whole missed week; rest days never count as failure; no "streak broken" messages.
- How-to content is liability-sensitive: it must be correct, checked once against a trusted source, and carry clear disclaimers, not generated fresh each time.
- Undecided: conflict handling for offline edits from two devices; availability of the name RepRoute in app stores and as a trademark has not been checked; whether beginners will pay is untested.

## Brand Commitments

Working name RepRoute (formerly "Your Gym"); name availability unchecked. Avatar is cozy, round and lovable with an original look, called Buddy in the app. The existing visual system is already specified in the UX spines (`.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/DESIGN.md` and `EXPERIENCE.md`); the frontend's `src/styles/tokens.css` is generated from that DESIGN.md. Init does not alter or restate them.

## Evidence on Hand

- Product brief: `.docs/planning-artifacts/briefs/brief-Your Gym-2026-10-18/brief.md`
- PRD: `.docs/planning-artifacts/prds/prd-Your Gym-2026-11-20/prd.md`
- Market research: `.docs/planning-artifacts/research/`
- UX spines, mockups and reviews: `.docs/planning-artifacts/ux-designs/ux-RepRoute-2026-11-21/`
- Architecture: `.docs/planning-artifacts/architecture/`
- Working frontend in `frontend/` and a backend in `backend/`.

Absences not to fabricate: no real users, no measured retention, no revenue, no payment flow, no testimonials, and no tested willingness to pay.

## Product Principles

1. Logging stays fast. The game feel must never slow down logging a set between sets.
2. Kind, never shaming. Buddy's sadness stays gentle; the body never changes as a punishment, and missed weeks are met with a restart, not guilt.
3. Beginners win conflicts. Guidance, animations, realistic goals and kind feedback come before features experienced lifters would want.
4. Works in the gym, signal or not. Core flows work offline and sync later.
5. Honest about what's new. The category isn't new; the playful, spatial form is.

## Accessibility & Inclusion

Every screen, the Gym Room included, must work by keyboard and screen reader, at 320 px width and at 200% text size (PRD NFR-8; details in the UX spine). Norwegian bokmål only, with fonts that render æ, ø and å.
