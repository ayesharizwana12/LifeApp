# LifeApp (working title: Lanternway)

A private app for goals, daily habits, faith and small family circles, for iPhone and Android.

This is Phase 1. It has been run and tested in a browser at phone size, against a real Supabase server on the development machine. It has **not** been run on a phone yet, there is no hosted server, and nothing is in an app store. [IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) lists exactly what works.

## Run it on your computer

You need Node 22 or newer. For accounts and circles you also need Docker.

```sh
npm ci
npm run web          # on-device mode: tracking, Salah and Quran, no accounts or circles
```

With accounts and circles:

```sh
npm run db:start                 # starts a private Supabase on this machine and prints a URL and a publishable key
cp .env.example .env.local       # paste both values in
npm run web
```

Emails are not really sent in this setup. Read them, including the sign-up code, at http://127.0.0.1:54324.

Two people can be tried out by opening a second browser profile. A phone cannot reach `127.0.0.1`, so to use a phone, put your computer's network address in `.env.local` instead.

## Checks

```sh
npm run typecheck && npm run lint && npm test
npm run test:backend                        # needs db:start
npm run build:web && npm run test:e2e       # needs db:start and .env.local
```

[TESTING.md](docs/TESTING.md) says what each one covers.

## Put it online for the family

1. **Create a Supabase project** at supabase.com (the free plan is enough to begin). Then:
   ```sh
   npx supabase@3.8.0 login
   npx supabase@3.8.0 link --project-ref YOUR_PROJECT
   npx supabase@3.8.0 db push
   ```
2. **Set up an email sender.** This step cannot be skipped. Supabase's built-in sender only writes to members of your Supabase team, two emails an hour, so your siblings would never receive their code. Any SMTP provider works. Enter it under Authentication, SMTP Settings.
3. **Copy the two emails** in `supabase/templates` into Authentication, Email Templates: "Confirm signup" and "Reset password". They must contain `{{ .Token }}`, or nobody can finish signing up. On a free project this is only possible after step 2.
4. **Under Authentication, Sign In / Providers, Email:** keep "Confirm email" on, set the minimum password length to 10 and the code length to 6.
5. **Give the app the server's address:** the project URL and the *publishable* key, as in `.env.example`. Never the secret key.

## Put it on phones

A free Expo account builds the app in the cloud, so no Mac is needed.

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
| Email sender | Several providers have a free tier that covers a family | Check the provider's current terms |
| Expo builds | 15 Android and 15 iOS builds a month | 19 USD a month and up |
| Apple | | 99 USD a year, needed for iPhones |
| Google Play | | 25 USD once, only for Play distribution |

Checked on 28 December 2026: [Supabase](https://supabase.com/pricing), [Expo](https://expo.dev/pricing), [Apple](https://expo.dev/blog/apple-developer-program-explained-free-vs-paid). The app uses no paid AI, maps, media or analytics service.

## Documents

[Requirements](docs/PRODUCT_REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [design system](docs/DESIGN_SYSTEM.md), [database](docs/DATABASE_SCHEMA.md), [privacy and security](docs/PRIVACY_AND_SECURITY.md), [content sources](docs/CONTENT_SOURCES.md), [roadmap](docs/DEVELOPMENT_ROADMAP.md), [testing](docs/TESTING.md), [status](docs/IMPLEMENTATION_STATUS.md), [changelog](docs/CHANGELOG.md).
