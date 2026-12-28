# Privacy and security

## What others can see

| | Only you | Your circles |
| --- | --- | --- |
| Goals and entries | Yes | Only a goal you share, at the level you pick: progress with amounts, percentage, or milestones |
| Notes on entries, and your reasons for a goal | Yes | Never |
| Salah, Quran progress, reflections | Yes | Never. A goal you make yourself, such as a reading habit, can be shared like any other goal |
| Word of the year, promise | Yes | Never |
| Name and avatar | | People in the same circle |
| Posts, likes, comments | | Members of that circle |
| What you add to a challenge | Your own numbers | Only the group's total |

In a group of two, the other person can work out your part from the total. The app cannot prevent that.

A post can say anything its writer chooses, including something about faith or health. Nothing is posted without a tap.

## How it is enforced

- Row Level Security on every table. The screens are not relied on for privacy.
- Tests sign in as other people and try to read private rows directly, with the exact ids. See `tests/backend/privacy.test.ts`.
- Invitation codes are random, stored only as a hash, expire, have a use limit and can be closed. Ten attempts, then a pause.
- Nobody can make an account without a working code. A person who joins with a code waits until someone who looks after the circle accepts them (this is on for new circles). Until then they see nothing in it, not even who is there, except its name.
- Limits on posts and comments per hour, and on the length of every text.
- Each person has a key of 20 characters, 14 of them secret. The server stores only a slow hash of it, and the app never stores it. Making a new key ends every other session.
- Signing out erases the data on that phone, and warns first if something has not been sent.
- Export and account deletion are in the app. Deletion removes the login and every row.
- Reports go to the circle's owner and admins. Blocking hides posts in both directions.
- The app contains only the server address and its publishable key. Secret keys must never be placed in it.
- No analytics, advertising or error-reporting service is included.

## Limits you should know about

- **It is not end-to-end encrypted.** Data is encrypted on its way, but whoever manages the Supabase project can technically read it. Tell your siblings who that is.
- **The on-device database is not separately encrypted.** It is protected by the phone's own lock and encryption. There is no app lock yet.
- **Anyone with a person's key can open their account.** It should live in a password manager or a locked note.
- **Whoever runs the Supabase project can replace a person's key**, and so open their account. That person would notice, because their own phone is signed out. The app itself gives nobody this power.
- **A cut-off phone keeps what is already on it**, and can still reach the server for up to an hour, until its pass runs out.
- **A stranger with a leaked code gets an empty account of their own** and the name of the circle. Decline them and close the code.
- **The website keeps its session in browser storage.** On an iPhone, a Home Screen app's storage is [separate from Safari's](https://bugs.webkit.org/show_bug.cgi?id=181849), so data and sign-in do not move from one to the other. That is why the app asks to be installed before a code is entered. The app asks iOS to protect its storage, and [WebKit's policy](https://webkit.org/blog/14403/updates-to-storage-policy/) names Home Screen use as a reason to agree, but iOS can still clear storage when the phone is very full, and deleting the app deletes it. Synced data comes back with the key.
- **Realtime delete messages contain the id of the deleted row** and are not filtered by the access rules. They hold no text, author or circle.
- **The free Supabase plan has no backups.** Each person's phone keeps a copy of personal data, but posts and comments exist only on the server.
- **`npm audit` reports 24 advisories (2 high)**, all in packages used by Expo's build tools and by the SVG library's CSS parser. The app gives that parser no outside input. Recheck with each Expo update.
- There has been no outside security review. Get one before opening the app to people beyond the family.

## Before going online

Follow "Put it online for the family" in the README, and turn on two-factor sign-in for the Supabase and GitHub accounts.
