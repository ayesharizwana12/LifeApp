# Database

The source of truth is `supabase/migrations`. Three files: personal data, circles, functions.

```mermaid
erDiagram
  users ||--|| profiles : has
  users ||--o| preferences : has
  users ||--o{ categories : owns
  users ||--o{ routines : owns
  users ||--o{ prayer_logs : owns
  users ||--o{ quran_sessions : owns
  users ||--o{ goals : owns
  categories ||--o{ goals : groups
  routines ||--o{ goals : orders
  goals ||--o{ goals : "parent of"
  goals ||--o{ goal_revisions : "schedule and target over time"
  goals ||--o{ entries : "logged as"
  goals ||--o{ goal_shares : "shown through"
  circles ||--o{ goal_shares : sees
  circles ||--o{ circle_members : has
  profiles ||--o{ circle_members : joins
  circles ||--o{ circle_invites : "opened by"
  circles ||--o{ posts : contains
  profiles ||--o{ posts : writes
  posts ||--o{ comments : has
  posts ||--o{ post_likes : has
  circles ||--o{ reports : receives
  profiles ||--o{ blocks : sets
  circles ||--o{ challenges : runs
  challenges ||--o{ challenge_participants : has
  challenge_participants ||--o{ challenge_entries : adds
```

## Personal tables

`preferences`, `categories`, `routines`, `goals`, `goal_revisions`, `entries`, `prayer_logs`, `quran_sessions`.

- One rule each: the owner, and nobody else.
- Shared columns: `created_at`, `updated_at` (when the person made the change), `deleted_at` (so deletions reach other devices), `synced_at` (set by the server, used by sync).
- Links between them include the owner, so a row cannot point at another person's goal even if its id is known.
- `goals.kind` is habit, task or outcome. `goals.tracking` is check, count, duration, amount or measure. Later modules are meant to build on these.

## Circle tables

- `goal_shares` is the only bridge from personal data. Constraints refuse an amount on a percentage or milestone share.
- `circle_invites` keeps only a hash of each code. The hash cannot be read through the API.
- `private.start_codes` holds hashes of codes for someone who joins without a circle, which is how the first person gets in.
- `challenge_entries` can be read only by the person who wrote them. Others get a total from `challenge_totals`.

## Functions the app calls

`check_code` (the only one that works before joining), `create_circle`, `create_invite`, `revoke_invite`, `join_circle`, `decide_join_request`, `leave_circle`, `remove_member`, `set_member_role`, `delete_circle`, `pin_post`, `challenge_totals`, `delete_my_account`. Each checks the caller. Helpers used by the rules live in a `private` schema that the API does not expose.

## Joining

A trigger on `auth.users` runs inside every sign-up. It takes one use of the code, makes the profile and the circle membership (waiting, if the circle asks for approval), or refuses the whole sign-up. The code is then removed from the person's details.

## Changing it

Add a new migration file. Never edit one that has been applied to a hosted project, and never change production by hand. New tables start with no access at all, so grants and rules must be written out.
