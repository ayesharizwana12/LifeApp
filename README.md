# LifeApp (working title: Lanternway)

A private app for goals, daily habits, faith and small family circles, for iPhone and Android.

This is Phase 1. The family uses it as a website added to the iPhone Home Screen, which costs nothing. It has been tested in Chrome and in Safari's engine at phone size, against a real Supabase server on the development machine. It has **not** been run on a real phone yet. [IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) lists exactly what works.

## Put it online for the family

Everything here happens in a web browser. You install nothing, pay nothing and share no password or secret key with anyone.

**1. Set up the database.**
Open [setup.sql](supabase/setup.sql) and press the "Copy raw file" button above the text (two overlapping squares). In [your Supabase project](https://supabase.com/dashboard/project/drnltlziuxlttpaqgbdu/sql/new), open the SQL Editor, paste, and press Run. If Supabase warns that the text changes or deletes things, continue: your project is empty, and the file only describes what may be deleted later. The result shows **your own first code**, like `ABCDE-FGHJK`. Keep it. It works once, within seven days.

**2. Switch off email confirmation.**
In Supabase, open [Authentication, Sign In / Providers](https://supabase.com/dashboard/project/drnltlziuxlttpaqgbdu/auth/providers), find **User Signups** above the list of providers, switch **Confirm email** off and press Save changes. (It is not inside the Email provider's own panel.) Leave "Allow new users to sign up" on. Strangers still cannot get in, because the database refuses anyone without a working code. You need no email sender.

**3. Let GitHub publish the website.**
In this repository open [Settings, Pages](https://github.com/ayesharizwana12/LifeApp/settings/pages). Under "Build and deployment", set Source to **GitHub Actions**.

**4. Merge the pull request.**
A few minutes later the app is at **https://ayesharizwana12.github.io/LifeApp/**. The [Actions page](https://github.com/ayesharizwana12/LifeApp/actions/workflows/website.yml) shows progress and has a "Run workflow" button if you need to publish again.

**5. Join on your own iPhone first.**
Open the address in Safari. Tap Share (in newer versions it is behind the three dots), then Add to Home Screen, then Add. Open the app from the Home Screen, choose "Join with a code", and enter your first code and your name. Save the key it shows you in Notes.

**6. Bring in the family.**
In the app, open Circles, create a circle, and make an invitation code. Send it. Each person does step 5 with that code, and you let them in under the circle's settings.

### When something goes wrong

| What happened | What to do |
| --- | --- |
| Your first code expired or was used | In the SQL Editor run `select private.first_code();` |
| Someone changed phones | They add the app on the new phone and choose "I have a key" |
| Someone lost their phone **and** their key | In the SQL Editor run `select private.new_key_for('Their name');` and give them the key in person. Their old key stops working, and the old phone is cut off within an hour. What was already on the old phone stays there, protected by its passcode |
| A code leaked | Close it in the circle's settings and decline anyone you did not expect. Nobody sees anything until you accept them |
| The app says the server is not finished | Step 2 was missed |
| Nobody used it for a week | Free projects are paused. Open Supabase and press Restore |

## Run it on your computer

You need Node 22 or newer. For circles you also need Docker.

```sh
npm ci
npm run web          # on-device mode: tracking, Salah and Quran, no circles
```

With circles:

```sh
npm run db:start                 # starts a private Supabase on this machine and prints a URL and a publishable key
cp .env.example .env.local       # paste both values in
npm run web
```

To get a first code, open the database (`docker exec supabase_db_app psql -U postgres -c 'select private.first_code()'`).

Two people can be tried out by opening a second browser profile. A phone cannot reach `127.0.0.1`, so to use a phone, put your computer's network address in `.env.local` instead.

## Checks

```sh
npm run typecheck && npm run lint && npm test
npm run test:backend                        # needs db:start
npm run build:web && npm run test:e2e       # needs db:start and .env.local
```

[TESTING.md](docs/TESTING.md) says what each one covers.

## Build a store app later

Not needed for the website version. A free Expo account builds the real app in the cloud, so no Mac is needed.

```sh
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest env:set --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value https://YOUR_PROJECT.supabase.co --visibility plaintext
npx eas-cli@latest env:set --environment preview --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value YOUR_PUBLISHABLE_KEY --visibility plaintext
```

`eas.json` already says which build uses which values.

| For | Command | Needs |
| --- | --- | --- |
| Android phones, directly | `npx eas-cli@latest build -p android --profile preview`, then open the link on each phone | Nothing paid |
| iPhones, through TestFlight | `npx eas-cli@latest build -p ios --profile production --auto-submit` | Apple Developer Program, 99 USD a year |
| Android, through Play internal testing | `npx eas-cli@latest build -p android --profile production`, then upload to Play Console | Google Play developer account, 25 USD once |

Create the two variables for the `production` environment as well before a production build. Before the first store upload, decide the final name and the identifiers in `app.json`, because identifiers cannot be changed afterwards.

**Expo Go.** `expo status` reports that the app uses nothing outside Expo Go, so scanning the code from `npm start` should open it. That has not been tried on a phone. Expo Go supports one SDK version at a time (this app uses 58) and shows Expo's icon and splash screen instead of the app's own. For daily use, install a build.

## Costs

| Service | Free | When it would cost |
| --- | --- | --- |
| Supabase | 500 MB database, 5 GB traffic, 50,000 monthly users | 25 USD a month for Pro. The free plan has **no backups** and pauses after a week in which nobody uses it |
| GitHub Pages, for the website | 100 GB traffic a month, for a public repository | Making the repository private needs a paid GitHub plan or another host |
| Expo builds | 15 Android and 15 iOS builds a month | 19 USD a month and up |
| Apple | | 99 USD a year, only for a real iPhone app |
| Google Play | | 25 USD once, only for Play distribution |

Checked on 28 December 2026: [Supabase](https://supabase.com/pricing), [Expo](https://expo.dev/pricing), [Apple](https://expo.dev/blog/apple-developer-program-explained-free-vs-paid). The app uses no paid AI, maps, media or analytics service.

## Documents

[Requirements](docs/PRODUCT_REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), [database](docs/DATABASE_SCHEMA.md), [privacy and security](docs/PRIVACY_AND_SECURITY.md), [content sources](docs/CONTENT_SOURCES.md), [roadmap](docs/DEVELOPMENT_ROADMAP.md), [testing](docs/TESTING.md), [status](docs/IMPLEMENTATION_STATUS.md), [changelog](docs/CHANGELOG.md).
