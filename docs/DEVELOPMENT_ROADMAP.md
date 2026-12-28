# Roadmap

Each phase starts after the one before it has been used for real. The order inside a phase is a suggestion.

| Phase | Contains |
| --- | --- |
| **1. Foundation** (built, needs testing on phones) | Accounts, goals, routines, insights, circles, challenges, Salah, Quran quest, avatar, themes, offline |
| **2. Specialized modules** | Reminders first, then reading, fitness, savings, journaling, vision board, Quran vocabulary and memorization, pausing goals, business projects |
| **3. Richer circles** | Photo posts, replies, mentions, polls, messages, accountability partners, weekly summary |
| **4. Personal world** | Full avatar studio, home and rooms, decorations, server-side rewards, asynchronous visits |
| **5. AI and integrations** | Coach and natural-language logging (opt-in, confirm before saving), calendar, Apple Health, Health Connect, widgets, watch |
| **6. Shared world** | Family village, shared garden, group photos, real-time meetups |

## Before Phase 2

1. Set up the server and publish the website (README).
2. Add it to the Home Screen of the family's iPhones, and fix what that shows.
3. Use it as a family for two weeks.

## What later phases need

- **Reminders:** web push works for Home Screen apps on iPhone. A real app needs push credentials. Texts must not reveal the goal on a locked screen.
- **Photos:** private storage with signed links, size limits, and a look at storage cost.
- **Audio, tafsir, vocabulary:** licences (see CONTENT_SOURCES.md).
- **AI:** a provider key kept on the server, a monthly limit, and consent. The app must keep working without it.
- **Rewards:** counted by the server, once per action, and never for worship.
