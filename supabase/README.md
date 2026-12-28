# Supabase

`migrations/` is the whole database: tables, access rules and functions, applied in order. Never change a hosted database by hand. Add a new migration instead.

`templates/` holds the two emails the app sends. Both show a six-digit code, because the app asks for a code and not for a link. A hosted project needs the same two templates (see "Put it online" in the main README).

`config.jsonc` configures the local copy only. Its raised rate limits exist for the tests.
