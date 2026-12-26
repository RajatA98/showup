# PRD: Showup

**Status:** Complete
**Last Updated:** 2026-12-25
**Source:** Rewritten for the enhancement round of 2026-12-11. Replaces the 2026-12-10 version (in git history), which was built around demo mode and seeded people.

Tagline: **Show up. No excuses. Or go on the Wall of Shame.**

## Overview

Showup is a gym accountability app for groups of friends. Each day a member posts a workout photo, takes a rest day, or files an excuse. A friend in the same group rules on each excuse. A missed day or a rejected excuse resets the streak and posts a card on the public Wall of Shame with a short scouting report.

The first version was built in one evening around a scripted demo and invented people. This round removes everything invented and brings the product to the standard of something real people can be invited to.

**The rule for this round: everything a person sees was done by a real person. Nothing is made up to fill space.**

**"Public" in this product means "every signed-in member", never "the internet".** A person without an account sees the landing page and nothing else.

## Goals

| # | Goal | How we know |
|---|---|---|
| G-1 | No invented content anywhere. | No screen, link preview or database row names a person who does not have an account. |
| G-2 | An empty product looks intentional. | Every list that can be empty says so in plain words and offers the next step. |
| G-3 | A first-time visitor understands the app from the landing page alone. | The name, the tagline and how it works are visible without an account and without fake examples. |
| G-4 | A stranger can be invited safely. | Accounts, photos and admin controls hold up when used by someone who is not the builder. Confirmed by the audit and security check. |
| G-5 | Changes can be made without fear. | The core flows are covered by automated checks that run before a change goes live. |

## Users

- **Visitor:** no account. Sees the landing page only: what the app is, sign up, sign in. Nothing else. (Builder, 2026-12-11: "if you don't have an account you don't see anything".)
- **Member:** signed in. Checks in daily, belongs to one or more friend groups, rules on friends' excuses.
- **Admin:** the builder. Can end the day and hide content.

## Core Flows

1. **Visit:** landing page, then sign up or sign in.
2. **Join:** sign up on one screen, or open a friend's invite link, sign up and land in their group.
3. **Check in:** post a gym photo (optionally public), take a rest day, or file an excuse with a photo, reason and note.
4. **Rule:** a friend in the same group approves or rejects a pending excuse. The first ruling is final.
5. **Miss:** a no-show or a rejected excuse sets the streak to 0 and posts a Wall of Shame card.
6. **Groups:** create a group, share its invite link, see each group's board.

## Functional Requirements

Priorities: **P0** must ship this round. **P1** is confirmed or dropped at the priorities discussion, after the audit shows the real state.

### Remove invented content (P0)

| ID | Requirement |
|---|---|
| X1 | Demo mode is removed. Its address no longer shows a demo. |
| X2 | No invented person (Marcus, Priya, Dre and the rest) appears on any screen, in the page title or description, or in a link preview. |
| X3 | The Workouts feed shows only posts that members chose to make public. |
| X4 | The Wall of Shame shows only cards created by a real miss. |
| X5 | The invented cards already stored are deleted, and are not recreated when the product is set up from scratch. |
| X6 | Stock photos and demo artwork are removed from the product. |
| X7 | Nothing that only the demo used is left behind. |

Acceptance:
- [ ] Given a visitor opens the old demo address, then they see the standard "page not found" screen or are sent to the landing page.
- [ ] Given a search of every screen and the stored data for the invented names, then none is found.
- [ ] Given no member has made a post public, then the Workouts feed shows no posts.
- [ ] Given no member has missed, then the Wall of Shame shows no cards.

### Landing page (P0)

> Out of date: since 2026-12-12 the address opens the app or sign-in, with no landing page.

| ID | Requirement |
|---|---|
| L1 | The first screenful shows the app name, the tagline, one sentence on what the app does, and one primary button to sign up. |
| L2 | Scrolling shows how it works in three steps: check in, file an excuse, friends rule. |
| L3 | The page explains the Wall of Shame in words and layout without naming an invented person. |
| L4 | The landing page shows no member content at all: no posts, no cards, no names. |
| L5 | A secondary link leads to sign-in. |
| L6 | The title and description describe the product and mention no invented person and no demo. |

Acceptance:
- [ ] Given a visitor who is not signed in, when they open the address, then they see the landing page and are not sent to sign-in.
- [ ] Given no public posts and no cards exist, then the page is complete and shows no empty box, zero counter or placeholder.
- [ ] Given a phone-width window, then the name, tagline and sign-up button are visible without scrolling.

### Members only (P0, new)

| ID | Requirement |
|---|---|
| V1 | Every screen except the landing page, sign-up and sign-in requires an account. A visitor who opens one is taken to sign-in, then on to the screen they wanted. |
| V2 | No member content (posts, photos, cards, names, profiles) can be read without an account by any route, including ones the screens do not offer. |
| V3 | Link previews of the site show only the product name and description. |

Acceptance:
- [ ] Given a person with no account opens the Workouts, Wall of Shame, Friends or any profile address, then they see sign-in.
- [ ] Given a request to the stored data with no account, then no card, post, profile or photo is returned.

### Profiles, usernames and pictures (P0, new; builder decisions of 2026-12-11)

| ID | Requirement |
|---|---|
| U1 | Every member has a unique username as well as their display name. The display name is not unique; the username is. |
| U2 | Usernames are case-insensitive: "Rajat", "rajat" and "RAJAT" are the same username. Nobody can take a username that differs from an existing one only by capital letters. |
| U3 | A username is 3 to 20 characters: letters, numbers and underscore. It is shown with an @ in front. |
| U4 | Sign-up asks for the username and says at once whether it is free. |
| U5 | A member can change their username later. The old one becomes free for others. |
| U6 | A member who signed up before usernames existed is asked to pick one the next time they open the app. |
| U7 | A member can sign in with either their email or their username, plus password. |
| U8 | A member can add, replace or remove a profile picture. Without one, their initial is shown as today. |
| U9 | The profile picture appears wherever the member's name does: board, Workouts posts, Wall of Shame cards, group lists. |
| U10 | Each member has a profile page showing picture, display name, @username, streak, and the gym posts they shared with everyone. |
| U11 | Any signed-in member can open any profile. Nobody without an account can. Group-only photos and excuses never appear on a profile. |
| U12 | Tapping a name or picture anywhere in the app opens that member's profile. |
| U13 | A member edits their own display name, username and picture from a settings screen, which also holds sign-out. |
| U14 | A small set of usernames is reserved and cannot be taken (for example admin, showup, support). |

Acceptance:
- [ ] Given @sam exists, when someone tries to sign up as "Sam" or "SAM", then they are told it is taken.
- [ ] Given a member signs in typing their username in capitals, then it works.
- [ ] Given a wrong email or wrong username, then the message is the same "Wrong email, username or password" in both cases.
- [ ] Given a member uploads a picture, then it shows on their board row and their next Wall of Shame card.
- [ ] Given a profile picture's address is opened by someone with no account, then it does not load.
- [ ] Given a member changes username, then their profile opens at the new address.

### Friends (P0, new; builder decisions of 2026-12-11)

| ID | Requirement |
|---|---|
| F1 | A member can send a friend request to another member. The other member accepts or declines. Friendship is always mutual. |
| F2 | A member sees their incoming and outgoing requests, and can cancel one they sent. |
| F3 | A member can remove a friend. The other person is not notified. |
| F4 | A member sees their friends list, with each friend's picture, name, @username, streak and today's status. |
| F5 | Friends see each other's gym posts. Every gym post goes to the poster's friends and groups. One switch on the post also shares it with everyone on Showup. |
| F6 | A member has a feed of gym posts from their friends and groupmates, newest first. This is separate from the Workouts feed of posts shared with everyone. |
| F7 | Friends do not rule on excuses. Only groupmates approve or call BS, as today. |
| F8 | Find by search: a member types a username and finds matching members. |
| F9 | Find by personal link: each member has their own link. Opening it shows their profile with "Add friend", after sign-up or sign-in if needed. |
| F10 | The personal link is also shown as a QR code on the member's profile, which another person can scan with a phone camera. |
| F11 | Find from anywhere: a member's profile, reached from a board, the Workouts feed or the Wall of Shame, has an "Add friend" button. |
| F12 | Suggested friends: a list of groupmates and friends-of-friends the member has not added yet. |
| F13 | A declined request can be sent again only after a waiting period, so a member cannot be pestered. |

Acceptance:
- [ ] Given A sends B a request, then B sees it and A sees it as pending. Neither sees the other's friends-only posts yet.
- [ ] Given B accepts, then each appears in the other's friends list and sees the other's gym posts.
- [ ] Given A and B are friends but share no group, when B files an excuse, then A sees no Approve or Call BS.
- [ ] Given A removes B, then neither sees the other's friends-only posts from that moment.
- [ ] Given a person with no account scans A's QR code, then they are taken to sign-up and afterwards land on A's profile.
- [ ] Given a search for "RAJ", then @rajat is found.

### Empty screens (P0)

| ID | Requirement |
|---|---|
| E1 | Workouts with no public posts: says so and invites the visitor to sign up or the member to post. |
| E2 | Wall of Shame with no cards: says nobody has missed yet. |
| E3 | Friends with no groups: explains groups and offers "create a group". |
| E4 | A group with one member: shows the invite link as the next step. |
| E5 | Empty-screen copy follows the product voice: short, flat, no exclamation marks. |

Acceptance:
- [ ] Given a brand-new account in a brand-new product, when the member visits every destination, then each one explains itself and none looks broken.

### Accounts (P0 as built; P1 additions)

| ID | Requirement | Priority |
|---|---|---|
| A1 | Sign-up asks for a name, an email and a password on one screen. | P0, exists |
| A2 | A returning person can sign in and sign out. | P0, exists |
| A3 | Mistakes are explained in plain words on the same screen. | P0, exists |
| A4 | A person who forgot their password can set a new one by email. | P1 |
| A5 | A person proves they own their email address before, or soon after, they can post. | P1 |
| A6 | A member can change their display name. | P0, see U13 |
| A7 | A member can delete their account, which removes their photos and check-ins. | P1 |
| A8 | Repeated wrong passwords or mass sign-ups from one source are slowed down. | P1 |

### Check-in, streak, rest days (P0, exists; must keep working)

| ID | Requirement |
|---|---|
| C1 | One check-in per day: Gym (photo required, caption optional), Rest (no photo), or Excuse (photo, reason of Sick, Injured or Travel, note up to 80 characters). |
| C2 | A gym post is private to the member's groups unless the member chooses to make it public. |
| C3 | Before posting, the member is told who will see the photo. |
| C4 | Gym or Rest raises the streak by 1. An approved excuse leaves it unchanged. A miss sets it to 0. |
| C5 | Rest days follow the member's rest-day schedule (see below), not a fixed 2 per week. |
| C6 | If the photo fails to send, the member is told and can retry. No check-in is recorded without its photo. |
| C7 | A day is a calendar day, midnight to midnight, on the member's own clock. A check-in at any time that day counts the same. Any day from Monday through today can still be filled in. (Builder, 2026-12-25) |
| C8 | The member's time zone is picked up from their device. There is nothing to set up. (Proposed) |
| C9 | There is no free pass for travel: members plan around a flight or file an excuse, and the group rules on it. (Builder, 2026-12-25. The Travel reason is not built yet.) |
| C10 | A workout from a watch or phone checks the member in without a photo. It needs 15 minutes, or 30 for a walk, goes to the member's groups only, and can fill any open day this week. The same workout never counts twice. (Builder, 2026-12-25) |

### Rest-day schedule (P0, not built yet; written before the weekly close, so revisit first)

| ID | Requirement |
|---|---|
| S1 | Each member sets how many rest days they take per week. The member decides the number; the product allows 0 to 6, so every member posts at least once a week. |
| S2 | The member can pin rest days to weekdays (for example Wednesday and Sunday). Pinned days repeat every week until changed. |
| S3 | On a pinned rest day nothing is required. The day counts as rested automatically, the streak continues and it is never a miss. |
| S4 | Rest days in the weekly number that are not pinned to a weekday are floating. A member uses one by tapping Rest on the day itself, as today. |
| S5 | When no floating rest days are left this week, Rest cannot be chosen. |
| S6 | A change to the number or to the pinned weekdays takes effect from tomorrow. Today is locked. |
| S7 | A member's weekly number and pinned weekdays are visible to their groupmates on the board. |
| S8 | The member sees "Rest days left this week: N" and which days are pinned. |
| S9 | A new member starts with 2 floating rest days and none pinned, matching today's behaviour. |

Acceptance:
- [ ] Given a member with Wednesday pinned and no check-in on Wednesday, when the day ends, then the streak is not reset and no card is posted.
- [ ] Given a member pins today as a rest day at 11pm with no check-in, when the day ends, then today is a miss.
- [ ] Given a weekly number of 3 with 2 pinned, then the member can tap Rest on 1 other day that week and not on a second.
- [ ] Given a member posts a gym photo on a pinned rest day, then it counts as a gym check-in and the rest day is not carried over.
- [ ] Given a member lowers their weekly number below the count of pinned days, then they are asked to unpin days first.

### Groups and rulings (P0, exists; must keep working)

| ID | Requirement |
|---|---|
| G1 | A member can create a group and belong to several. |
| G2 | Each group has an invite link. Opening it signs the person up or in, then adds them to the group. |
| G3 | A group's board lists each member with name, streak and today's status, and updates without a refresh. |
| G4 | Only a member who shares a group with the filer can rule on an excuse. Nobody rules on their own. |
| G5 | The first ruling is final. |
| G9 | An excuse nobody has ruled on when the week closes counts as approved. (Builder, 2026-12-25) |
| G6 | A member can leave a group. (P1) |
| G7 | Groups are private. Only members of a group can see that it exists, its name, member list or invite code. There is no group search or directory. The one exception is a person holding a valid invite link, who sees the group's name before joining. (Builder, 2026-12-25; the exception is proposed) |
| G8 | Joining is by invite only (builder, 2026-12-25). The invite link shows a "Join this group?" step before the person is added. (Confirm step proposed) |

### Wall of Shame and scouting report (P0, exists; must keep working)

| ID | Requirement |
|---|---|
| W1 | Visible to every signed-in member and to nobody without an account. Newest first. New cards appear without a refresh. |
| W2 | A card shows name, streak lost, ruling and the scouting report. No photo. For a rejected excuse it says only "Excuse rejected": the reason and note stay in the group and never appear on the card or in the report. (Builder, 2026-12-25) |
| W3 | A card is created when the week closes, at most one per member per week. |
| W4 | The report is 2 to 3 short sentences about the skip only, never the reason or note of an excuse. Never about body, weight, appearance or anything personal. No profanity. Refers to the person by name, not by pronoun. |
| W5 | If a written report is not ready in time, a pre-written one is used, so a card always posts. |

### Photos and privacy (P0, exists; must be verified)

| ID | Requirement |
|---|---|
| P1 | A photo not marked public is visible only to signed-in members who share a group with the poster. |
| P2 | Excuse photos are never public. |
| P3 | A member cannot read another member's private data by any route, including ones the screens do not offer. |

Acceptance:
- [ ] Given a private photo's address is opened by someone who is not in a shared group, then the photo does not load.
- [ ] Given member A and member B share no group, then B cannot see A's check-ins, excuse notes or group names.

### Admin and moderation (P0 basics; P1 additions)

| ID | Requirement | Priority |
|---|---|---|
| M1 | The builder's account is the admin. Ordinary members never see or can use admin controls. | P0 |
| M2 | The admin can hide any card or public post. | P0, card hiding exists |
| M3 | Each week closes on its own after Monday 8:00am on the member's clock, with no one pressing a button. Any day without a gym post, a rest day or an excuse that held is a miss: streak to 0 and one Wall of Shame card. | P0 (builder, 2026-12-25: backfill within the week) |
| M5 | No missed week is ever skipped. If the run fails or is late, the week is still closed, once. (Today a run only closes the most recent week.) | P0 |
| M6 | A new member's first required day is the day after they sign up. | P0 |
| M4 | A member can report a public post or card. | P1 |

### Reliability (P1, confirmed after audit)

| ID | Requirement |
|---|---|
| R1 | When something fails, the member sees a plain message and a way to retry, never a blank or broken screen. |
| R2 | Slow screens show that they are loading. |
| R3 | A wrong address shows a "page not found" screen in the product's style with a way home. |
| R4 | The core flows (sign up, check in, rule, miss, join by invite) are covered by automated checks. |
| R5 | The builder can find out that something broke for a member without the member reporting it. |

### Navigation and voice (applies throughout)

| ID | Requirement |
|---|---|
| N1 | Copy is short, flat and deadpan, with no exclamation marks and no emoji except the streak flame. |
| N2 | Every screen is usable on a phone held upright. |
| N3 | The current light visual style is kept. This round does not redesign. |

## Non-Goals

| Not in this round | Why |
|---|---|
| Rebuilding from scratch or changing the visual design | The product works. This round cleans and hardens it. |
| A replacement demo or sample data mode | Invented content is what this round removes. |
| Majority voting on excuses | The first ruling decides. |
| Notifications, comments, kudos, follows | Separate features. |
| Money penalties, diet check-ins, automatic checks on photos | Separate features. |
| Home-screen install, offline use | Not needed yet. |

## Edge Cases

| Case | Expected behavior |
|---|---|
| A member with no groups files an excuse | They are told nobody can rule on it until they join or create a group. |
| A member with a pending excuse when the week closes | It counts as approved (G9). |
| A member's first ever day is a miss | Streak lost shows 0 days. The card still posts. |
| Two members share a name | Both are shown. Names are not unique. |
| A visitor opens a member-only screen | They are taken to sign-in, then on to the screen they wanted. |
| An invite link with a wrong or old code | A plain message says the link does not work. |
| The only public post is hidden by the admin | The Workouts feed shows its empty screen. |

## Open Questions

| Question | Who answers | Blocking |
|---|---|---|
| Which P1 items ship this round? | Builder, at the priorities discussion after the audit | Yes, for the plan |
| Should email confirmation block posting, or only remind? | Builder | No |
| The bottom tab called "Friends" currently lists groups. With real friends added, what are the tabs called and what does each hold? | Builder | Yes, for the plan |
| Should a member be able to block another member (no requests, no profile view)? | Builder | No |
| S1 and S6 together let a member raise their weekly rest number any day, effective tomorrow. Friends can see it (S7), which is the only check. Is that enough, or should the number change only from next Monday? | Builder | No |
| Should a deleted account's Wall of Shame cards stay (name only) or go? | Builder | No |
