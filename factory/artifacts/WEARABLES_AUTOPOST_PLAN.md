# Phone Fitness Tracker Auto-Post Plan: ShowUp

**Status:** Draft for discussion
**Last Updated:** 2026-12-15

Paste this into Claude to talk it through. Phase 1 was built on 2026-12-25; names and details differ, so see `HANDOFF.md`.

## Where connections live

Connections live at `/settings` under "Connected apps". Phase 1 adds the Apple Health Shortcuts setup and the personal token there. A direct Garmin connection is planned as phase 2.

## App context

- **ShowUp:** https://github.com/RajatA98/showup, live at https://showup-sooty.vercel.app. Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Auth, Postgres, Storage, Realtime), on Vercel. Used as an iPhone Home Screen web app (PWA). No native app.
- **Core loop:** each day a member posts a workout photo (Gym), logs a Rest day (2 per week) or files an Excuse. The AI scout (Claude Haiku) writes Wall of Shame reports. Friends see posts in groups.
- **Data:** `checkins` has `user_id`, `day`, `type` (gym, rest, excuse), `photo_path`, `caption`, `is_public`, excuse fields, **one row per user per day** (`unique (user_id, day)`). `wall_cards` holds Wall of Shame cards. `profiles` holds streak, rest_used, week_start, on_wall. "Today" is US Central time, weeks start Monday. All writes go through server code; row security only allows reads.
- **In progress:** gallery upload, backfilling missed days of the current week, and a Wall of Shame decided once on Monday at 8am for the previous Mon to Sun week.

**Goal for now:** keep it simple. When someone logs a workout in the phone's built-in fitness tracker, Apple Health / Fitness on iPhone (main platform) or Google Health Connect on Android, it posts to ShowUp automatically, so people who forget to post are not shamed. Garmin, Strava, Hevy and others come later.

## Why the phone tracker first

Many watches and apps already write their workouts into Apple Health (Apple Watch, and apps like Hevy, Strong, Fitbod, Peloton, Nike Training Club) or Health Connect on Android. Reading the phone's own store covers a lot of sources with one connection, without signing up for any vendor program.

The catch: Apple Health and Health Connect are on-device only, with no web API, and a PWA cannot read them ([Terra on mobile-only sources](https://docs.tryterra.co/help-center/help-topics/data-api-sdk/mobile-sdk-setup-permissions-and-crashes/mobile-only-sources-need-sdk-not-web-or-rest)). So something on the phone has to send the workout to ShowUp.

## Options for Phase 1

| Option | How it works | Pros | Cons |
|---|---|---|---|
| **A. iOS Shortcuts automation** | User installs a shared ShowUp shortcut and adds a personal automation with the **Apple Watch Workout** trigger, which Apple lists as able to run automatically ([Apple Support](https://support.apple.com/guide/shortcuts/add-automations-apdfbdbd7123/ios)). When a workout ends, the shortcut uses **Find Health Samples** (type Workouts, sort by start date, limit 1) ([action reference](https://matthewcassinelli.com/actions/find-health-samples/)) and sends a POST with "Get Contents of URL" ([Apple](https://support.apple.com/guide/shortcuts/request-your-first-api-apd58d46713f/ios)) to a ShowUp webhook with the user's personal token. | No App Store, no native code, free, ships in days, works with any workout saved to Apple Health (including third-party apps that write there). | iPhone only. Setup takes a few manual steps per user. The trigger is tied to Apple Watch workouts, so iPhone-only workouts logged by other apps may not fire it (needs a device test). Health permission for Shortcuts must be allowed. Less reliable than native code. |
| **B. Minimal Expo companion app** | Small React Native app that asks for HealthKit (iOS) or Health Connect (Android) access, reads new workouts, and posts them to ShowUp. Health Connect supports background reads with an extra permission ([Android docs](https://developer.android.com/health-and-fitness/health-connect/read-data)). | Covers iPhone and Android, most reliable, can catch missed workouts on next open. | Needs Apple Developer account, App Store review, a second codebase, and users must install another app. Weeks of work, not days. |
| **C. Simpler fallback: "Sync from phone" is not possible in a PWA** | A web page cannot read Apple Health or Health Connect, so there is no pure-PWA sync button. | | Not an option. |
| **C2. Manual fallback** | Member posts a screenshot of their workout summary from the gallery (gallery upload is being built now). | Zero new integration, works on Android today. | Not automatic. |

## Recommendation

**Phase 1: Option A, the iOS Shortcuts automation, plus the manual screenshot fallback for Android.** It is the simplest realistic way to get an automatic post from the phone into a PWA, and Rajat's users are mostly on iPhone. Build the ShowUp side so it accepts a generic "tracked workout" from any sender, so the Expo companion app (Option B) can plug into the same endpoint later and bring Android and more reliability.

**Phase 1.5 (later):** Expo companion app for HealthKit and Health Connect once Shortcuts proves people want auto-posting.

## Open decisions for Rajat

| # | Decision | Suggested default |
|---|---|---|
| 1 | Does a tracked workout count without a photo? | Yes. It saves the streak and keeps the member off the wall. It shows as a "tracked workout" card with source "Apple Health", and a photo can be added later. |
| 2 | Visible to friends by default? | Yes, to the member's groups like a normal check-in; off the public Workouts feed unless opted in. |
| 3 | Anti-cheat minimums | At least 15 minutes. Walking counts only at 30+ minutes. Shortcuts cannot easily prove heart rate, so duration is the main check for now. |
| 4 | Day already has a check-in | Do nothing to the streak (one per day is already enforced); attach the workout details to that day. |
| 5 | Backfill and Monday 8am Wall of Shame | Use the workout's start time to pick the day. A workout from earlier in the current week fills that missed day, same as gallery backfill. Anything arriving before Monday 8am counts for the previous week. |
| 6 | Consent and privacy | Opt-in. Read workouts only, never routes or location. Show the source label. Revoking the token stops posting. |
| 7 | Android in Phase 1 | Manual screenshot via gallery until the companion app. |

## Architecture sketch

- **Token:** Settings > Connections > "Connect iPhone workouts" creates a personal token (shown once), stored hashed in `ingest_tokens` (`user_id`, `token_hash`, `created_at`, `last_used_at`, `revoked_at`).
- **Endpoint:** `POST /api/ingest/workout` on Vercel. Header `Authorization: Bearer <token>`. Body: `{ source, external_id?, started_at, ended_at, duration_s, activity_type }`. Returns 200 quickly.
- **Tables:** `ingest_tokens`; `imported_workouts` (`user_id`, `source`, `external_id`, `started_at`, `day`, `activity_type`, `duration_s`, `status`, `checkin_id`, unique (`user_id`, `source`, `started_at`) for dedupe). `checkins`: add `source` (default photo) and allow no photo for tracked posts.
- **Mapping:** pure function `qualifies(workout)` next to `lib/rules.ts`. If it qualifies and the day has no check-in, insert a gym check-in and run `applyCheckin`. Respect the backfill window.
- **Shortcut setup page:** step-by-step guide with the token and a link to the shared shortcut.

```mermaid
flowchart LR
  W[Apple Watch workout ends] --> S[Shortcuts automation]
  S --> H[Find latest Health workout]
  H --> E[POST /api/ingest/workout with token]
  E --> T{Valid token?}
  T -- no --> R[401]
  T -- yes --> D[(imported_workouts dedupe)]
  D --> Q{Qualifies?}
  Q -- no --> X[Ignored]
  Q -- yes --> C{Check-in that day?}
  C -- yes --> A[Attach details]
  C -- no --> P[Gym check-in, update streak]
```

## Phase 1 milestones

| Step | Work | Done when |
|---|---|---|
| 1.1 | Migration: `ingest_tokens`, `imported_workouts`, `checkins.source`. | Migration applied, no change for existing posts. |
| 1.2 | `qualifies` rules with tests, mapping to a check-in, backfill window. | Tests pass for dedupe, minimum duration, same-day check-in, backfill. |
| 1.3 | `/api/ingest/workout` with token auth. | curl with a valid token creates one check-in; repeats do nothing. |
| 1.4 | Settings page: create, copy, revoke token; setup guide. | Rajat connects his own iPhone. |
| 1.5 | Build and share the shortcut; test on a real Apple Watch, including a workout logged by a third-party app. | Ending a workout posts to ShowUp without opening the app. |
| 1.6 | Feed card for tracked workouts. | Friends see the tracked post with its source label. |

## Later

- **Expo companion app:** reads HealthKit and Health Connect, covers Android and iPhone-only workouts, posts to the same endpoint. Needs App Store and Play releases.
- **Garmin:** Connect Developer Program reopened Oct 2026. Starter tier is free for businesses, push delivery, limited users; Enterprise adds history for a fee. OAuth 2.0. [Overview](https://developer.garmin.com/gc-developer-program/overview/), [DC Rainmaker](https://www.dcrainmaker.com/2026/10/garmin-connect-api-revamps-connect-developer.html).
- **Hevy:** public API with OAuth for apps (up to 10 accounts, then review) and signed `workout.created` webhooks. Best strength-app connector. [Docs](https://developers.hevy.com/), [Auth](https://developers.hevy.com/authentication).
- **Strava:** has OAuth and webhooks, and many watches sync to it, but the API Policy effective June 1, 2026 says Strava data may be shown only to the user who connected it (2.3), may not be used to operate an AI application (5.3), and bans third-party MCP servers (5.16). Risky for a friends feed with an AI scout. [Policy](https://www.strava.com/legal/api_policy), [Webhooks](https://developers.strava.com/docs/webhooks/).
- **Strong, Fitbod, Peloton, Nike Training Club:** no public API; they sync to Apple Health, so the phone tracker route covers them. **JEFIT:** beta personal-token API, Elite only ([guide](https://www.jefit.com/open-training-api.txt)). **MyFitnessPal:** not accepting API requests ([MFP](https://www.myfitnesspal.com/api)).
- **Aggregators:** Terra $499/mo ([pricing](https://docs.tryterra.co/unified-api/pricing)), Junction $300/mo ([pricing](https://www.junction.com/pricing)), Rook $399/mo ([pricing](https://tryrook.io/pricing/)), Spike from $450/mo ([pricing](https://www.spikeapi.com/pricing)). Still need a native app for Apple Health.
- **MCP:** good for agent access ("Claude, log my workout", `get_streak`), not for background posting, which needs webhooks or Shortcuts. A small ShowUp MCP server could come later with per-user tokens. Community Garmin MCPs exist ([example](https://github.com/colincooperio/garmin-mcp)); the official [Strava connector](https://claude.com/marketplace/connectors/strava) is for personal use only.

## Open questions

- Does the Apple Watch Workout trigger also fire for workouts saved by third-party apps, or only Watch workouts? Test on device in step 1.5.
- Should tracked workouts be worth the same streak credit as a photo post?
- How many ShowUp users are on Android?
