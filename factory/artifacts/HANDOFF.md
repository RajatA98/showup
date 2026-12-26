# Handoff: Showup

**Written:** 2026-12-25. Replaces the 2026-12-16 handoff, which did not know about pull requests 1 to 7.
**First:** run `git fetch`. Work also lands on GitHub from other tools.

## On branch `watch-workouts` (pushed for review, not live)

- Watch workouts: Settings makes a personal key, an iPhone Shortcut posts to `/api/ingest/workout`.
- Private groups: only members can read a group, its people and its invite code. Joining asks first.
- Wall of Shame needs an account. Rejected cards never show the reason or note.
- An excuse nobody ruled on counts as approved when the week closes.
- Group boards show every excuse still waiting this week, not only today's.
- The day someone signs up is not a required day.
- Live updates now join as the signed-in member. Before, the board never updated live.

## To go live, in this order

1. The live database recorded one migration under a different number. Fix the record, then apply:
   ```
   supabase migration repair --linked --status reverted 20261216072136
   supabase migration repair --linked --status applied 20261216050000
   supabase db push --include-all
   ```
2. Merge straight after. The old site cannot open invite links once step 1 is done.
3. Add `CRON_SECRET` in Vercel and redeploy. It was missing, so no week has ever closed. The first run judges last week.
4. Test the Shortcut on a real iPhone, with an Apple Watch and with a Garmin.

## Not built

- Direct Garmin connection (needs a business application to Garmin), Android, MCP.
- The Travel excuse reason. The rest-day schedule.
- Adding a photo to a day a watch already filled.
- Closing weeks older than the last one, if the scheduled job is down for over a week.

## Tests

`npm test` for the rules. `npm run test:db` for the database, against a local Supabase only.
