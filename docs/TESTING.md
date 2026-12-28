# Testing

## Results, 28 December 2026

| Check | Result |
| --- | --- |
| TypeScript, strict | No errors |
| ESLint | No errors or warnings |
| Unit tests | 58 of 58 passed |
| Server tests, against a real local Supabase | 23 of 23 passed |
| Browser tests, whole app with two people | 10 of 10 passed, plus a tour that takes screenshots |
| Font check of all 6,236 ayat | Passed |
| iOS and Android JavaScript bundles | Build without errors |
| iOS or Android app on a phone or simulator | **Not run.** The development machine has neither |

## What covers what

| Topic | Where |
| --- | --- |
| Registration, email code, sign in, wrong password, reset, sign out | `tests/e2e/account.spec.ts` |
| Expired session, offline, retries, duplicates, conflicts | `tests/unit/sync.test.ts`, `tests/backend/sync.test.ts` |
| Recurrence, time zones, daylight saving, streaks, excused days, goal hierarchy, progress | `tests/unit/tracking.test.ts` |
| Who can see what, invitations, blocking, reports, leaving, account deletion | `tests/backend/privacy.test.ts` |
| Circle, shared achievement, like, comment, challenge | `tests/e2e/circles.spec.ts` |
| Salah, Quran quest, right-to-left reader, bookmarks | `tests/e2e/faith.spec.ts` |
| Exact Quran text, quest planning, questions | `tests/unit/quran.test.ts` |
| Prayer times, including polar places | `tests/unit/prayer.test.ts` |
| Theme contrast | `tests/unit/theme.test.ts` |

## Not covered by automated tests

- Data export, and the native storage code (SQLite, secure storage), which the browser does not use.
- Screen readers, large text, older phones, battery use.
- Behaviour with a large history over years.

## Running them

Both the server and browser tests first wait until the local server sends an email with a code (`tests/ready.ts`). In its first seconds after a start it sends a built-in email without one.

`npm run test:e2e` drives the build in `dist`, so run `npm run build:web` first. Set `CHROMIUM_PATH` to use a browser that is already installed, and `SCREENSHOTS=some/folder` to save pictures of every screen.

After changing the Quran text or font: `pip install fonttools uharfbuzz && python3 scripts/check-arabic-font.py`.

## To try on the first phone build

1. Sign up, close the app fully, open it again.
2. Turn on flight mode, log something, restart, turn it off, and check a second phone.
3. Open the reader: marks, line height, scrolling through Al-Baqara.
4. Join a circle from a second phone with a code.
5. Turn on VoiceOver or TalkBack and complete one habit. Set the largest text size and look at Today.
6. Sign out and check that the next person sees nothing.
