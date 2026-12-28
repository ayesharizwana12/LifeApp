# Product requirements

**Purpose:** become a better version of yourself, one meaningful action at a time. First users: one person and their siblings. The design allows more families and private groups later.

## Rules every feature follows

- Logging takes one tap where it can, and can always be undone.
- Everything is private until the person shares it, and the server enforces that.
- Finishing an action is not the same as reaching a result. Training never marks a pull-up goal as reached.
- History is kept when a goal changes.
- Excused days are never failures. There is no shaming text, and the avatar is never sad or ill.
- Worship is never ranked, scored, rewarded or compared. It does not light windows in the scene, does not enter insights percentages, and has no streaks.
- No rankings for health, body weight or money.
- Quranic text, translations and explanations come from named sources. If there is no verified source, the app says so.
- The core works without AI and without a paid service.

## Phase 1 acceptance criteria

"Browser" means an automated test drives the real app in a browser against a real local server. "Server" means a test calls the server directly.

| # | Criterion | How it was checked |
| --- | --- | --- |
| 1 | Register and sign in | Browser and server. Changed by the owner: a shared code and a name replace email and password |
| 2 | Customizable profile | Browser |
| 3 | Light or dark, and a palette | Browser |
| 4 | Custom life areas | Browser |
| 5 | Goals and recurring habits | Browser and unit |
| 6 | Log and undo | Browser |
| 7 | Progress is right | Unit and browser |
| 8 | Data survives closing the app | Browser |
| 9 | Works offline | Browser, including a restart while offline |
| 10 | Two or more people in a circle | Browser and server |
| 11 | Share selected achievements | Browser and server |
| 12 | Others like and comment | Browser and server |
| 13 | Private goals stay private | Server, by guessing ids and calling the API directly |
| 14 | Group challenge | Browser and server |
| 15 | Daily Salah, private | Browser and server |
| 16 | Daily Quran quest, verified text | Browser and unit |
| 17 | Quran progress is kept | Browser |
| 18 | Basic avatar | Browser |
| 19 | Loading, empty and error states | Built on each screen. Reviewed by eye, and only partly covered by tests |
| 20 | Works without paid AI | There is no AI in the app |

None of these has been checked on a physical phone yet.
