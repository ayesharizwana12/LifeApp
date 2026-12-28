# Testing

## Results, 28 December 2026

| Check | Result |
| --- | --- |
| TypeScript, strict | No errors |
| ESLint | No errors or warnings |
| Unit tests | 61 of 61 passed |
| Server tests, against a real local Supabase | 32 of 32 passed |
| Browser tests, whole app with two people, in Chrome and in Safari's engine | 15 of 15 passed in each |
| `setup.sql` pasted into an empty local database | Works. A second paste changes nothing. All server tests pass on the result |
| Font check of all 6,236 ayat | Passed |
| iOS and Android JavaScript bundles | Build without errors |
| iOS or Android app on a phone or simulator | **Not run.** The development machine has neither |

## What covers what

| Topic | Where |
| --- | --- |
| Joining, key, wrong key, lost phone, lost key, sign out | `tests/e2e/account.spec.ts` |
| Getting in without a code, leaked, used, closed and expired codes, replacing keys | `tests/backend/joining.test.ts` |
| Install, and everything offline | `tests/e2e/website.spec.ts` |
| Expired session, offline, retries, duplicates, conflicts | `tests/unit/sync.test.ts`, `tests/backend/sync.test.ts` |
| Recurrence, time zones, daylight saving, streaks, excused days, goal hierarchy, progress | `tests/unit/tracking.test.ts` |
| Who can see what, invitations, blocking, reports, leaving, account deletion | `tests/backend/privacy.test.ts` |
| Circle, shared achievement, like, comment, challenge | `tests/e2e/circles.spec.ts` |
| Salah, Quran quest, right-to-left reader, bookmarks | `tests/e2e/faith.spec.ts` |
| Exact Quran text, quest planning, questions | `tests/unit/quran.test.ts` |
| Prayer times, including polar places | `tests/unit/prayer.test.ts` |
| Theme contrast | `tests/unit/theme.test.ts` |

## Not covered by automated tests

- A real iPhone: adding to the Home Screen, the share sheet, and what iOS does with stored data over weeks.
- Data export, and the native storage code (SQLite, secure storage), which the browser does not use.
- Screen readers, large text, older phones, battery use.
- Behaviour with a large history over years.

## Running them

`npm run test:e2e` drives the build in `dist`, so run `npm run build:web` first. Put `BASE_PATH=/LifeApp` before both commands to test it in the folder GitHub Pages uses. Set `CHROMIUM_PATH` to use a browser that is already installed, and `SCREENSHOTS=some/folder` to save pictures of every screen.

After changing the Quran text or font: `pip install fonttools uharfbuzz && python3 scripts/check-arabic-font.py`.

## To try on the first iPhone

1. Add the website to the Home Screen, join there with a code, close the app fully, open it again.
2. Turn on flight mode, log something, restart, turn it off, and check a second phone.
3. Open the reader: marks, line height, scrolling through Al-Baqara.
4. Let a second person in who joined with a code. Then use "I have a key" on another phone.
5. Turn on VoiceOver or TalkBack and complete one habit. Set the largest text size and look at Today.
6. Sign out and check that the next person sees nothing.
