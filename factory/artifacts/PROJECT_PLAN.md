# Project Plan: Showup

**Status:** Complete
**Last Updated:** 2026-12-10

Built from `PRD.md` and `LOCKED_DECISIONS.md`. Eight phases, built in order in one workspace, because each depends on the one before. Every slice ends with a commit and a push, so the live site moves forward with each one.

## Dependencies

```
1 Foundation - 2 Landing page - 3 Rules and demo - 4 Accounts - 5 Photo check-in - 6 Wall of Shame - 7 Board and rulings - 8 Finish
```

---

## Phase 1: Foundation

**Objective:** a live, correctly titled site connected to Supabase.

| Slice | Work | Done when |
|---|---|---|
| 1.1 | Create the Next.js app with TypeScript and Tailwind. Ignore `.env.local` and `.claude/`. | The app runs locally. Committed. |
| 1.2 | Theme: black, white, gold, one accent, bold type, square shapes. Title, description, social tags, gold flame icon on black. | Page source contains the exact title and description from the PRD. |
| 1.3 | Create the Supabase project. Turn "Confirm email" off. Add keys to `.env.local` and Vercel. | A test read from the app succeeds. |
| 1.4 | Link the repo to Vercel and deploy to the production address. | The public address loads in a private window. |

**Covers:** L6, N2, N3.

## Phase 2: Landing page

**Objective:** a page that explains the app at a glance.

| Slice | Work | Done when |
|---|---|---|
| 2.1 | `WallCard` component in the stat-line layout. | Renders Marcus's card from plain data. |
| 2.2 | Landing page: name, tagline, Marcus card, primary button, then ruling prompt, three steps, second card, sign-in link. Static, with nothing hidden until scrolled. | The whole card is visible without scrolling at phone and desktop widths. Still present with scripts off. |

**Covers:** L1 to L5, N4.

## Phase 3: Rules and demo mode

**Objective:** the tested rules, and the Marcus ruling anyone can try.

| Slice | Work | Done when |
|---|---|---|
| 3.1 | `lib/rules.ts`, tests first: check-in effect on streak, rest-day count and weekly reset, miss, approved and rejected excuse, card content for no-show and rejected excuse, pre-written reports. | Tests pass. |
| 3.2 | `BoardRow` and `ExcusePanel` components. | Render checked in, resting, pending, nothing yet, and ON THE WALL OF SHAME states. |
| 3.3 | `/demo`: seeded board, hint, Call BS reveal with stat lines one at a time, Approve message, Judge again, Reset, sign-up prompt. Runs on the device and saves nothing. | A first-time visitor reaches the card within 20 seconds. Works offline after load. |

**Covers:** D1 to D4, D6 to D9. **Risk:** the reveal animation can absorb time; keep it to simple timed steps.

## Phase 4: Accounts

**Objective:** quick sign-up with no verification.

| Slice | Work | Done when |
|---|---|---|
| 4.1 | Migration in `supabase/migrations`: `profiles`, readable by signed-in members. A profile is created automatically with each new account. | Signing up creates a profile row with the name. |
| 4.2 | One-screen sign-up (name, email, password) and sign-in, plain error messages, sign out. Member-only screens send visitors to sign-in and back. | New email to signed-in check-in screen within 3 seconds, on wifi and on cellular. |

**Covers:** A1 to A6.

## Phase 5: Photo check-in

**Objective:** the real daily action.

| Slice | Work | Done when |
|---|---|---|
| 5.1 | Migration: `checkins`, the private photo bucket, upload access limited to each member's own folder, read access for signed-in members. | A signed-in upload succeeds; a signed-out read fails. |
| 5.2 | Shrink photos on the phone to 1024 pixels, JPEG. Camera opens on phones. Consent line shown before posting. | A large phone photo posts within 10 seconds. |
| 5.3 | Check-in server action using the tested rules: Gym, Rest, Excuse. One per day. Streak and "Rest days left: N of 2". | All PRD checks for check-in and streak pass. |

**Covers:** C1 to C9, S1 to S8, P1 to P3.

## Phase 6: Wall of Shame

| Slice | Work | Done when |
|---|---|---|
| 6.1 | Migration: `wall_cards`, readable by everyone, with seeded cards. | A visitor without an account sees at least 3 cards. |
| 6.2 | `/wall` page, newest first, live additions. Bottom navigation: Check in, Board, Wall of Shame. | A new card appears on a second phone within 3 seconds. |

**Covers:** W1 to W5, W7 to W9, N1.

## Phase 7: Board and rulings

| Slice | Work | Done when |
|---|---|---|
| 7.1 | `/board`: every member with streak and today's status, live. Pending excuses show reason and note, photo on tap. | A check-in on one phone shows on another within 3 seconds. |
| 7.2 | Ruling server action: refuses the filer and any second ruling. Call BS resets the streak, sets ON THE WALL OF SHAME, and creates the card with a pre-written report. | Two near-simultaneous taps record exactly one ruling. |
| 7.3 | Scouting report from Claude Haiku with a 5-second limit, replacing the pre-written text when it arrives. Inputs capped and passed as data, never as instructions. | With the key removed, a card still posts. |

**Covers:** G1 to G6, W6, R1 to R6.

## Phase 8: Finish

| Slice | Work | Done when |
|---|---|---|
| 8.1 | Admin controls: End day, Hide. | Ordinary members cannot see or call them. |
| 8.2 | Further demo scenarios: no-show, gym check-in, rest day. | Each shows its effect on streak, rest days and the Wall of Shame. |
| 8.3 | Phone pass across every screen. | The main paths run twice without a fault. |

**Covers:** E1, E2, R7, D5.

## If time is short, drop in this order

8.2, 8.1, 7.3. Never drop phases 1 to 5.

## Needed from the builder

1. Approval to create a Supabase project and deploy to Vercel under the builder's accounts, and to commit and push to the public repo after each slice.
2. An Anthropic API key for the scouting report, added to Vercel. Optional: pre-written reports are used without it.
3. One email to mark as the admin account.

---

## Appendix: event launch checklist (not part of the product)

Showup is entered in Supabase Builder Day Austin. Voting and submission happen on the event's platform. These are the only things the event asks of the build:

- The site is live at a public address and the repo is public.
- The page title, description and icon are set before submitting, because the event's preview is taken once.
- The landing page explains the app without any tap, for the same reason.
- Supabase is in real use when submitting. Phase 4 (accounts) satisfies this.
- Commits are frequent and dated today, with no secret keys in the repo.
- Submit after Phase 4 passes on a real phone, then keep building.
