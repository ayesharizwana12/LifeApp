# Architecture

Expo SDK 58, React Native 0.88, TypeScript (strict), Expo Router. The server is Supabase: Postgres, Auth and Realtime. There is no server code beyond the SQL in `supabase/migrations`.

```mermaid
flowchart LR
  subgraph Phone
    UI[Screens] --> Rec[Records in memory]
    Rec --> DB[(On-device database)]
    DB <--> Sync
    UI --> Q[Circles, fetched live]
  end
  subgraph Supabase
    Auth
    Personal[(Personal tables: owner only)]
    Social[(Circle tables: members only)]
  end
  Sync <--> Personal
  Sync -- "only what was shared" --> Social
  Q <--> Social
```

## Two kinds of data

**Personal data lives on the phone first.** Goals, entries, Salah and Quran progress are written to the on-device database and shown at once. Sync runs afterwards, so tracking never waits for a connection.

**Circle data lives on the server.** Feeds, comments and challenges need a connection. They refresh through Realtime, with a check every 30 seconds in case a live message is missed.

Circles never read personal tables. When someone shares a goal, the app writes a small separate row (`goal_shares`) at the level they chose, and the database rejects a row that carries more than its level allows.

## Folders

| Folder | Holds |
| --- | --- |
| `src/domain` | Rules with no screen or network: schedules, streaks, progress, prayer times, quest planning |
| `src/data` | On-device storage, sync, session, circle queries |
| `src/app` | One file per screen |
| `src/features`, `src/ui` | Shared pieces, and the basic controls |
| `src/theme`, `src/scene` | Themes, and the drawn landscape and avatar |
| `src/content/quran` | The bundled text, with checksums |

## How sync behaves

1. Every change is saved with "not sent yet". Unsent rows are sent in batches, and a rejected row does not hold back the others.
2. The app then asks for everything the server received since last time.
3. If two devices changed the same row, the later change wins, by when it was made. The other version is kept on the device, not thrown away.
4. The id of a yes/no entry is derived from the goal and the date, so ticking a habit on two offline phones gives one entry. Posts carry an id chosen by the phone, so a retry cannot post twice.
5. The Me screen shows the state: saved on this phone, waiting, synced, or failed.

## Decisions

| Decision | Reason |
| --- | --- |
| No separate sync product | One small tested module covers this need, with no extra service to pay for |
| Goal targets are versioned by date | Changing a target does not rewrite past days |
| The Quran is bundled | Works offline, costs nothing to serve, and can be checked against a checksum |
| A code to join and a key to come back, no email or password | The family asked for it, and it needs no email service. Supabase Auth still makes a real login for each person: the key is the password, and the address is made up from its first six characters. So every access rule works by person, as before |
| The code is checked by a trigger on the login table | No account can exist without a working code, even if a setting is wrong. There is no separate server function to run |
| Only the server's owner can replace a lost key | A circle admin who could do it in the app could open a sibling's private records. The owner of the Supabase project can already read the database, so this adds no new power |
| GitHub Pages | Free, no extra account and no access token. The website is only files |
| Drawn scene instead of a 3D engine | Small and quick to start. The avatar is saved as settings, so a later 3D version can use the same choices |
| Website on the Home Screen first | Everyone has an iPhone, and a real iPhone app needs a paid Apple membership. The same code still builds the phone app |

## Main dependencies

Zustand (state), TanStack Query (circle data), React Hook Form and Zod (forms), Reanimated and Gesture Handler, react-native-svg (scene, avatar, icons), expo-sqlite, expo-secure-store, supabase-js, adhan (prayer times).
