// Joins the migrations into supabase/setup.sql, the one file pasted into the SQL Editor of a new Supabase project.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const files = readdirSync('supabase/migrations').sort();
const parts = files.map(f => ({ version: f.split('_')[0], name: f.replace(/^\d+_|\.sql$/g, ''), sql: readFileSync(`supabase/migrations/${f}`, 'utf8').trim() }));
writeFileSync('supabase/setup.sql', `-- Sets up a new, empty Supabase project. Made by scripts/make-setup-sql.mjs from supabase/migrations; do not edit it here.
-- Paste all of it into the SQL Editor and press Run. If anything goes wrong, nothing is changed.
-- The result at the bottom is your own first code. It works once, for seven days.
begin;

${parts.map(p => p.sql).join('\n\n')}

-- Remembers what has been applied, so the Supabase command line tool can take over later.
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
alter table supabase_migrations.schema_migrations enable row level security;
insert into supabase_migrations.schema_migrations (version, name) values ${parts.map(p => `('${p.version}', '${p.name}')`).join(', ')};
commit;

select private.first_code() as "your first code";
`);
