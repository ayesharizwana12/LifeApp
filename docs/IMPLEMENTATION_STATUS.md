# Implementation status

As of 28 December 2026, version 0.1.0. "Working" means used and tested in a browser at phone size against a local server. **Nothing has run on a physical phone, no server is hosted, and no app has been built or published.**

## Working

- **Account:** sign up with an emailed code, sign in, reset password, sign out, delete, export. On-device mode without an account, and moving that data into an account later.
- **Onboarding:** theme, avatar, word of the year, promise, areas, first goals, faith choices. Everything can be skipped and changed later.
- **Today:** greeting, scene, progress, Salah, Quran quest, goals by time, area, priority or list, routines, swipe actions, undo, circle news. Sections can be hidden and moved.
- **Goals:** habits, tasks and results. Yes/no, counts, minutes, amounts, measurements. Daily, chosen weekdays, times per week, every few days, monthly, once. Linked goals, excused days, editing earlier days.
- **Streaks and insights:** daily and weekly runs, consistency, heat map, weekly chart, filters by area and period.
- **Circles:** create, code, approval, roles, remove, leave, delete, feed, likes, comments, pinned posts, reports, blocking, three sharing levels.
- **Challenges:** collaborative, one shared total, no ranking.
- **Faith:** five prayers and optional ones, excused days, calculation methods, manual minutes, city list.
- **Quran:** all surahs offline, bookmarks, text size, three pathways, sessions of 5 to 30 minutes that can be resumed.
- **Look:** six themes, light and dark, accent colours, reduced movement, layered avatar.

## Partly there

| Feature | What is missing |
| --- | --- |
| Avatar | Flat drawing with a basic set of choices. No 3D, outfits by season, or profile photo |
| Themes | Landscape, colours and decoration. No sound, weather, or custom backgrounds |
| Prayer times | Chosen from a city list. No use of the phone's location, no reminders |
| Quran pathways | Three. The others are listed in the app as unavailable, with the reason |
| Dashboard | Hide and reorder. No resizing and no "quest" view |
| Invitations | Codes. No links, since these need a web domain |
| Conflicts | The losing version is kept on the device, but there is no screen to view it |
| Moderation | Reports and removal. No muting |
| Privacy levels | Per circle and per goal. No sharing with one selected person |

## Not started

Reminders, photos, journaling, vision board, timers, checklists inside a goal, fitness, reading, finance and business modules, messages, gamification, virtual world, AI, health and calendar connections, widgets. See DEVELOPMENT_ROADMAP.md. The app shows no buttons for these.

## Known problems

- Right after the server restarts, the first live update can be missed. The feed catches up within 30 seconds.
- On the web, the first load is about 8 MB, because it includes the whole Quran.
- `npm audit` lists advisories in build tools. See PRIVACY_AND_SECURITY.md.

## Needed from the owner

| What | For |
| --- | --- |
| A Supabase project | Accounts and circles outside the development machine |
| An email sender (SMTP) | Sign-up codes for anyone who is not on the Supabase team |
| An Expo account | Building the app |
| Apple Developer Program | Any iPhone |
| Google Play developer account | Only for Play distribution |
| Final name and identifiers | Before the first store upload |

Costs and steps are in the README. Decisions are in ARCHITECTURE.md.
