# Locked Decisions: Showup

**Status:** Complete
**Last Updated:** 2026-12-10

Presearch was skipped by the builder's decision: the stack was already named in the original spec, and the builder delegated the remaining choices. Two council rounds (Codex, Claude Fable, Claude Opus) reviewed the product and raised the technical risks recorded here.

## Stack

| Area | Decision | Why |
|---|---|---|
| App framework | Next.js (App Router) with TypeScript | Pages render on the server, so the first view shows real content at once. One codebase for pages and server logic. |
| Styling | Tailwind CSS | Fast to write a strict black, white and gold look without a component library. |
| Hosting | Vercel, deployed from the GitHub repo | Already signed in on this machine. Every push goes live. |
| Accounts | Supabase Auth, email and password, "Confirm email" turned off | No emails are sent, so sign-up is instant. |
| Database | Supabase Postgres | Holds profiles, check-ins and Wall of Shame cards. |
| Photo storage | Supabase Storage, one private bucket | Photos are never public. Shown through short-lived links. |
| Live updates | Supabase Realtime | Board and Wall of Shame update without a refresh. |
| Scouting report | Claude Haiku 5.5 (`claude-haiku-5-5`) called from the server, 5-second limit, pre-written fallback | Fast and cheap for 3 sentences. If no key is available, pre-written reports are used throughout. |
| Tests | Vitest, for the streak and rest-day rules only | The rules are the one part where a silent mistake would be embarrassing live. |

## Architecture decisions

1. **The landing page is static and server-rendered.** No data loading, no animation that hides content, no redirect. The Marcus card is plain markup.
2. **All changes to data go through the server.** Check-ins, rulings, misses and end of day run in server actions that check who is signed in, apply the tested rules, then write with elevated rights. The database's row security lets signed-in members read, and lets no one write directly. This resolves the original spec's conflict, where one member could not change another's streak.
3. **Rules live in one place.** Pure functions in `lib/rules.ts` decide streak, rest days, week reset and the content of a card. The demo and the real app both call them.
4. **A ruling is recorded once.** The update only succeeds while the excuse is still pending, so two people tapping together cannot both win.
5. **Demo mode runs on the device.** Seeded data, local state, pre-written report. It saves nothing and needs no connection after loading. It lives in its own folder (`app/demo` and `components/demo`) and can be deleted without touching the rest.
6. **Photos are shrunk on the phone** to at most 1024 pixels wide, JPEG, before upload. Path `{user_id}/{uuid}.jpg`. Members can upload only into their own folder.
7. **"Today" is the date in US Central time.** The week starts on Monday.
8. **Everyone joins one group.** There is a single shared group, "Everyone". No group tables are needed in this version.
9. **The admin is one flagged account.** `profiles.is_admin` unlocks End day and Hide.
10. **Secrets stay out of the repo.** Keys live in Vercel's settings and a local `.env.local` that is ignored by git. The `.claude/` folder is ignored too.

## Data model

- **profiles:** id (same as the account id), display_name (max 20), streak, rest_used, week_start, on_wall, is_admin, created_at
- **checkins:** id, user_id, day, type (gym, rest, excuse), photo_path, caption, excuse_reason (sick, injured), excuse_note (max 80), excuse_status (pending, approved, rejected), decided_by, hidden, created_at. One per user per day.
- **wall_cards:** id, user_id (empty for seeded cards), display_name, day, streak_lost, excuse, evidence, ruling, report_text, hidden, created_at

Live updates are on for profiles, checkins and wall_cards.

## Decision checkpoint

| Decision | Plain-English consequence | Reversibility | Cost / risk | If this is wrong |
|---|---|---|---|---|
| Next.js on Vercel | The site is live from the first push | Easy | Free tier | Little to lose; standard choice |
| Supabase for accounts, data, photos, live updates | One service covers four needs | Hard | Free tier | The whole app depends on it |
| No email verification | Anyone can sign up with a made-up address | Easy | Junk and impersonating accounts | Admin hides content; turn verification on later |
| All writes through the server | Members cannot tamper with streaks | Medium | Slightly more code per action | Slower to build, but safe |
| One shared group | Strangers see each other's photos | Medium | Inappropriate uploads | Consent line, private storage, hide switch |
| Demo runs on the device | Demo cannot break and saves nothing | Easy | Demo and real app can drift | Shared rules and components limit drift |
| Claude Haiku for reports | Needs a key from the builder | Easy | Small per-call cost | Pre-written reports take over |
