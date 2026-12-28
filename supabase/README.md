# Supabase

`migrations/` is the whole database: tables, access rules and functions, applied in order. Never change a hosted database by hand. Add a new migration instead.

`setup.sql` is all migrations in one file, for pasting into a new, empty project. After changing a migration run `npm run db:setup-file`; a test fails if you forget. Once a project is set up, paste only the new migration into its SQL Editor, or link the project and use `npx supabase@3.8.0 db push`.

`config.jsonc` configures the local copy only. Its raised rate limits exist for the tests. "Confirm email" is off there and must be off in the hosted project too.

Two functions are for the person who runs the server. They work in the SQL Editor and cannot be called from the app: `private.first_code()` and `private.new_key_for('Name')`.
