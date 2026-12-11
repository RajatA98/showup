# Problem Summary: Showup

**Status:** Complete
**Last Updated:** 2026-12-10

## The idea in one line

Post your workout photo every day. Miss a day and the AI roasts you on the Wall of Shame, automatically. The only way out is a sick note someone else believes.

**Tagline:** Show up. No excuses. Or go on the Wall of Shame.

## What it is about

Consistency in the gym. The daily check-in and the streak are the product. The Wall of Shame is the consequence of missing, not the point of the app.

## The problem it solves

Workout apps reward showing up but do nothing when you skip. Friends let each other off the hook. Showup makes skipping visible and makes excuses go through other people.

## Who it is for

- **Visitors:** people seeing the app for the first time, without an account.
- **Members:** people who sign up and check in every day.
- **The admin:** the person running the app, who can end the day and hide content.

## Core product behavior

- **Sign-up:** one short screen with a name, an email and a password. No verification step. The person lands straight on the check-in.
- **Daily check-in**, one per person per day: Gym (photo required), Rest (no photo), or Excuse (photo required, reason Sick or Injured, short note).
- **Rest limit:** 2 rest days per week, Monday to Sunday. Rest is unavailable once both are used, and the app shows how many are left.
- **Streak:** Gym or Rest adds 1. An approved excuse keeps the streak without adding to it.
- **Excuse ruling:** another member taps Approve or Call BS. The first person to rule decides.
- **A miss** (rejected excuse, or no check-in when the day ends) resets the streak to 0, greys out the person's row with ON THE WALL OF SHAME until their next check-in, and posts a card to the Wall of Shame with no one pressing publish.
- **The card:** headed WALL OF SHAME, then the name, streak lost, excuse, evidence, ruling, and a 2 to 3 sentence scouting report written by AI in a cold scout's voice. No images. A pre-written report is used if the AI is slow or fails.
- **The report is about the skip and the excuse only.** Never body, weight, appearance or anything personal. It uses the person's name, never "he" or "him".
- **Photos:** seen only by signed-in members. Excuse photos never appear in public. Only the excuse reason and note appear on the card.
- **One shared group** in this version, called "Everyone". Private friend groups with invite links come later.
- **Demo mode:** needs no account and saves nothing. It walks through each scenario with seeded people, opening on Marcus's "Sick, Thermometer 98.6" excuse: rejected excuse, approved excuse, no-show, gym check-in, rest day. It is self-contained and can be removed in one step once the app is in real use.

## Voice and look

- Serious and deadpan. The app never jokes and never breaks character.
- Short, flat sentences. No exclamation marks. No emoji except the streak flame.
- Black background, white text, gold for streaks and the primary button, a second accent color. Large bold type. Box-score layouts. No rounded playful shapes.

## Not in this version

Several groups, invite links, a public workout feed, home-screen install, email verification, diet check-ins, money penalties, generated images, Call BS on gym check-ins, automatic checks on photos, majority voting, kudos, comments, follows, notifications, offline use, automatic end-of-day rollover.

## Context that is not part of the product

Showup is being built as a solo entry for Supabase Builder Day Austin on 2026-12-10. The event's voting, submission and preview happen on the event's own platform and are not features of Showup. The event only affects the order of the build and a short launch checklist, both kept in `PROJECT_PLAN.md`.

## History

- Renamed from "Mamba". All Kobe Bryant and "bench" wording removed.
- Reviewed twice by a council (Codex, Claude Fable, Claude Opus). Kept against their advice, by the builder's decision: photo upload, the 2 rest days limit, and sign-up as a core part of the product.
- A live count of visitors' rulings in demo mode was proposed and then removed by the builder: Showup has no voting feature of its own.
