-- Personal data. Every table here is readable and writable by its owner only.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Nothing in public is reachable unless it is granted below.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

-- Last write wins, decided by the time the person made the change, not the time it arrived.
-- An older change that arrives late is dropped here and kept on the device as a conflict record.
create function private.stamp_sync() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := least(new.updated_at, now() + interval '5 minutes');
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then return null; end if;
    new.user_id := old.user_id;
    new.created_at := old.created_at;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'New member' check (char_length(btrim(display_name)) between 1 and 40),
  avatar jsonb not null default '{}' check (jsonb_typeof(avatar) = 'object' and pg_column_size(avatar) < 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 40), ''), 'New member'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create table public.preferences (
  id uuid primary key,
  user_id uuid not null unique default auth.uid() references auth.users on delete cascade,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  icon text not null check (char_length(icon) <= 40),
  color text not null check (char_length(color) <= 20),
  template text check (char_length(template) <= 40),
  is_sensitive boolean not null default false,
  sort integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.routines (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  time_of_day text not null default 'anytime' check (time_of_day in ('morning','afternoon','evening','anytime')),
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  unique (id, user_id)
);

create table public.goals (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid,
  parent_id uuid,
  routine_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  why text check (char_length(why) <= 500),
  kind text not null check (kind in ('habit','task','outcome')),
  horizon text not null default 'none' check (horizon in ('life','year','quarter','month','week','none')),
  tracking text not null default 'check' check (tracking in ('check','count','duration','amount','measure')),
  time_of_day text not null default 'anytime' check (time_of_day in ('morning','afternoon','evening','anytime')),
  is_priority boolean not null default false,
  sort integer not null default 0,
  achieved_on date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  unique (id, user_id),
  check (parent_id is distinct from id),
  -- The owner is part of each key, so a row can never point at someone else's data.
  foreign key (category_id, user_id) references public.categories (id, user_id) on delete no action deferrable initially deferred,
  foreign key (parent_id, user_id) references public.goals (id, user_id) on delete no action deferrable initially deferred,
  foreign key (routine_id, user_id) references public.routines (id, user_id) on delete no action deferrable initially deferred
);

-- A goal's schedule and target, versioned by date. Changing a target adds a row, so past days keep
-- being measured against the target that applied then.
create table public.goal_revisions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  goal_id uuid not null,
  effective_from date not null,
  recurrence jsonb not null check (jsonb_typeof(recurrence) = 'object' and recurrence ? 'type' and pg_column_size(recurrence) < 1000),
  target numeric(14,2) not null default 1 check (target > 0),
  start_value numeric(14,2) not null default 0,
  unit text check (char_length(unit) <= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

-- One logged action. For yes/no habits the id is derived from goal and date, so two offline devices
-- ticking the same habit produce one row, not two.
create table public.entries (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  goal_id uuid not null,
  local_date date not null,
  status text not null default 'done' check (status in ('done','excused')),
  value numeric(14,2) not null default 1,
  note text check (char_length(note) <= 1000),
  occurred_at timestamptz not null default now(),
  timezone text check (char_length(timezone) <= 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade
);

create table public.prayer_logs (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  local_date date not null,
  prayer text not null check (prayer in ('fajr','dhuhr','asr','maghrib','isha','witr','tahajjud','sunnah','adhkar_morning','adhkar_evening')),
  status text not null check (status in ('completed','excused','not_applicable')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  unique (user_id, local_date, prayer)
);

create table public.quran_sessions (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  local_date date not null,
  pathway text not null check (char_length(pathway) <= 40),
  minutes integer not null check (minutes between 1 and 240),
  surah integer not null check (surah between 1 and 114),
  from_ayah integer not null check (from_ayah >= 1),
  to_ayah integer not null,
  steps text[] not null check (cardinality(steps) between 1 and 12),
  done_steps text[] not null default '{}',
  answers jsonb not null default '{}' check (pg_column_size(answers) < 8000),
  reflection text check (char_length(reflection) <= 5000),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  check (to_ayah >= from_ayah),
  check (done_steps <@ steps)
);

do $$ declare t text; begin
  foreach t in array array['preferences','categories','routines','goals','goal_revisions','entries','prayer_logs','quran_sessions'] loop
    execute format('create trigger stamp before insert or update on public.%I for each row execute function private.stamp_sync()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "owner only" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create index on public.%I (user_id, synced_at)', t);
  end loop;
end $$;
create index on public.goal_revisions (goal_id, user_id);
create index on public.entries (goal_id, user_id, local_date);
create index on public.goals (parent_id, user_id);
create index on public.goals (category_id, user_id);
create index on public.goals (routine_id, user_id);
