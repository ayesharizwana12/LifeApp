-- Sets up a new, empty Supabase project. Made by scripts/make-setup-sql.mjs from supabase/migrations; do not edit it here.
-- Paste all of it into the SQL Editor and press Run. If anything goes wrong, nothing is changed.
-- The result at the bottom is your own first code. It works once, for seven days.
begin;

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

-- Circles: the only place where one person can see anything of another's.
create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 50),
  description text not null default '' check (char_length(description) <= 300),
  theme text not null default 'becoming' check (char_length(theme) <= 20),
  approval_required boolean not null default false,
  created_by uuid references public.profiles on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.circle_members (
  circle_id uuid not null references public.circles on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  status text not null default 'active' check (status in ('active','pending')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index on public.circle_members (user_id);
create unique index one_owner_per_circle on public.circle_members (circle_id) where role = 'owner';

create table public.circle_invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  code_hash bytea not null unique,
  hint text not null,
  created_by uuid references public.profiles on delete set null,
  expires_at timestamptz not null,
  max_uses integer not null check (max_uses between 1 and 50),
  uses integer not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.circle_invites (circle_id);

create table private.join_attempts (user_id uuid not null references auth.users on delete cascade, at timestamptz not null default now());
create index on private.join_attempts (user_id, at);

create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index on public.blocks (blocked_id);

create function private.is_member(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circle_members where circle_id = c and user_id = (select auth.uid()) and status = 'active');
$$;
create function private.is_admin(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circle_members where circle_id = c and user_id = (select auth.uid()) and status = 'active' and role in ('owner','admin'));
$$;
create function private.is_open(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circles where id = c and archived_at is null);
$$;
create function private.blocked_with(other uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (blocker_id = (select auth.uid()) and blocked_id = other) or (blocked_id = (select auth.uid()) and blocker_id = other));
$$;
-- A profile is visible to people in the same circle, and to admins deciding on a join request.
create function private.can_see_profile(other uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members me join public.circle_members them using (circle_id)
    where me.user_id = (select auth.uid()) and me.status = 'active' and them.user_id = other
      and (them.status = 'active' or me.role in ('owner','admin')));
$$;

create table public.goal_shares (
  goal_id uuid not null,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  circle_id uuid not null references public.circles on delete cascade,
  level text not null check (level in ('full','percent','milestone')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  percent integer check (percent between 0 and 100),
  detail text check (char_length(detail) <= 120),
  milestone text check (char_length(milestone) <= 120),
  updated_at timestamptz not null default now(),
  primary key (goal_id, circle_id),
  foreign key (goal_id, user_id) references public.goals (id, user_id) on delete cascade,
  foreign key (circle_id, user_id) references public.circle_members (circle_id, user_id) on delete cascade,
  -- Circles never read goals or entries. They see only this row, and the database refuses to store
  -- an amount for a goal that is shared as a percentage or as milestones.
  constraint only_full_shares_carry_detail check (level = 'full' or detail is null),
  constraint milestone_shares_carry_no_percent check (level <> 'milestone' or percent is null)
);
create index on public.goal_shares (circle_id, user_id);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null default 'text' check (kind in ('text','achievement','reflection')),
  body text not null default '' check (char_length(body) <= 2000),
  achievement jsonb check (achievement is null or (jsonb_typeof(achievement) = 'object' and pg_column_size(achievement) < 1000)),
  pinned_at timestamptz,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  check (btrim(body) <> '' or achievement is not null),
  check ((kind = 'achievement') = (achievement is not null))
);
create index on public.posts (circle_id, created_at desc);
create index on public.posts (author_id, created_at desc);

create table public.post_likes (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index on public.post_likes (user_id);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index on public.comments (post_id, created_at);
create index on public.comments (author_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles on delete cascade,
  circle_id uuid not null references public.circles on delete cascade,
  post_id uuid references public.posts on delete cascade,
  comment_id uuid references public.comments on delete cascade,
  reason text not null check (char_length(reason) between 1 and 300),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id, comment_id) = 1)
);
create index on public.reports (circle_id);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  created_by uuid default auth.uid() references public.profiles on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  unit text not null check (char_length(btrim(unit)) between 1 and 20),
  group_target numeric(14,2) not null check (group_target > 0),
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on and ends_on <= starts_on + 366)
);
create index on public.challenges (circle_id, ends_on);

create table public.challenge_participants (
  challenge_id uuid not null references public.challenges on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);
create index on public.challenge_participants (user_id);

create table public.challenge_entries (
  challenge_id uuid not null,
  user_id uuid not null default auth.uid(),
  local_date date not null,
  value numeric(14,2) not null check (value >= 0 and value <= 1000000),
  updated_at timestamptz not null default now(),
  primary key (challenge_id, user_id, local_date),
  foreign key (challenge_id, user_id) references public.challenge_participants (challenge_id, user_id) on delete cascade
);

create function private.post_circle(p uuid) returns uuid language sql stable security definer set search_path = '' as $$ select circle_id from public.posts where id = p; $$;
create function private.can_see_post(p uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.posts where id = p and (private.is_member(circle_id) and not private.blocked_with(author_id)));
$$;
create function private.challenge_circle(c uuid) returns uuid language sql stable security definer set search_path = '' as $$ select circle_id from public.challenges where id = c; $$;

do $$ declare t text; begin
  foreach t in array array['profiles','circles','circle_members','circle_invites','blocks','goal_shares','posts','post_likes','comments','reports','challenges','challenge_participants','challenge_entries'] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

grant select on public.profiles, public.circles, public.circle_members, public.blocks, public.goal_shares, public.posts, public.post_likes, public.comments, public.reports, public.challenges, public.challenge_participants, public.challenge_entries to authenticated;
grant update (display_name, avatar, updated_at) on public.profiles to authenticated;
grant update (name, description, theme, approval_required, archived_at, updated_at) on public.circles to authenticated;
-- The hash itself is never readable.
grant select (id, circle_id, hint, expires_at, max_uses, uses, revoked_at, created_at) on public.circle_invites to authenticated;
grant insert (blocked_id), delete on public.blocks to authenticated;
grant insert (goal_id, circle_id, level, title, percent, detail, milestone, updated_at), update (goal_id, circle_id, level, title, percent, detail, milestone, updated_at), delete on public.goal_shares to authenticated;
grant insert (id, circle_id, kind, body, achievement), update (body, edited_at), delete on public.posts to authenticated;
grant insert (post_id), delete on public.post_likes to authenticated;
grant insert (id, post_id, body), update (body, edited_at), delete on public.comments to authenticated;
grant insert (circle_id, post_id, comment_id, reason), update (resolved_at) on public.reports to authenticated;
grant insert (id, circle_id, title, description, unit, group_target, starts_on, ends_on), delete on public.challenges to authenticated;
grant insert (challenge_id), delete on public.challenge_participants to authenticated;
grant insert (challenge_id, local_date, value, updated_at), update (challenge_id, local_date, value, updated_at), delete on public.challenge_entries to authenticated;

create policy "see self and circle members" on public.profiles for select to authenticated using (id = (select auth.uid()) or private.can_see_profile(id));
create policy "edit self" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "members read" on public.circles for select to authenticated using (private.is_member(id));
create policy "admins edit" on public.circles for update to authenticated using (private.is_admin(id)) with check (private.is_admin(id));

create policy "members read members" on public.circle_members for select to authenticated
  using (user_id = (select auth.uid()) or (private.is_member(circle_id) and (status = 'active' or private.is_admin(circle_id))));
create policy "admins read invites" on public.circle_invites for select to authenticated using (private.is_admin(circle_id));

create policy "see own blocks" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy "block someone you can see" on public.blocks for insert to authenticated with check (blocker_id = (select auth.uid()) and private.can_see_profile(blocked_id));
create policy "unblock" on public.blocks for delete to authenticated using (blocker_id = (select auth.uid()));

create policy "read shared progress" on public.goal_shares for select to authenticated using (user_id = (select auth.uid()) or (private.is_member(circle_id) and not private.blocked_with(user_id)));
create policy "share own goal" on public.goal_shares for insert to authenticated with check (user_id = (select auth.uid()) and private.is_member(circle_id) and private.is_open(circle_id));
create policy "update own share" on public.goal_shares for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.is_member(circle_id));
create policy "stop sharing" on public.goal_shares for delete to authenticated using (user_id = (select auth.uid()));

create policy "read posts" on public.posts for select to authenticated using (author_id = (select auth.uid()) or (private.is_member(circle_id) and not private.blocked_with(author_id)));
create policy "write posts" on public.posts for insert to authenticated with check (author_id = (select auth.uid()) and private.is_member(circle_id) and private.is_open(circle_id));
create policy "edit own posts" on public.posts for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own posts, or any as admin" on public.posts for delete to authenticated using (author_id = (select auth.uid()) or private.is_admin(circle_id));

create policy "read likes" on public.post_likes for select to authenticated using (private.can_see_post(post_id));
create policy "like" on public.post_likes for insert to authenticated with check (user_id = (select auth.uid()) and private.can_see_post(post_id));
create policy "unlike" on public.post_likes for delete to authenticated using (user_id = (select auth.uid()));

create policy "read comments" on public.comments for select to authenticated using (author_id = (select auth.uid()) or (private.can_see_post(post_id) and not private.blocked_with(author_id)));
create policy "comment" on public.comments for insert to authenticated with check (author_id = (select auth.uid()) and private.can_see_post(post_id) and private.is_open(private.post_circle(post_id)));
create policy "edit own comments" on public.comments for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own comments, or any as admin" on public.comments for delete to authenticated using (author_id = (select auth.uid()) or private.is_admin(private.post_circle(post_id)));

create policy "reporter and admins read" on public.reports for select to authenticated using (reporter_id = (select auth.uid()) or private.is_admin(circle_id));
create policy "report" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()) and private.is_member(circle_id)
  and circle_id = private.post_circle(coalesce(post_id, (select c.post_id from public.comments c where c.id = comment_id))));
create policy "admins resolve" on public.reports for update to authenticated using (private.is_admin(circle_id)) with check (private.is_admin(circle_id));

create policy "members read challenges" on public.challenges for select to authenticated using (private.is_member(circle_id));
create policy "members create challenges" on public.challenges for insert to authenticated with check (created_by = (select auth.uid()) and private.is_member(circle_id) and private.is_open(circle_id));
create policy "creator or admin deletes" on public.challenges for delete to authenticated using (private.is_member(circle_id) and (created_by = (select auth.uid()) or private.is_admin(circle_id)));
create policy "members read participants" on public.challenge_participants for select to authenticated using (private.is_member(private.challenge_circle(challenge_id)));
create policy "join" on public.challenge_participants for insert to authenticated with check (user_id = (select auth.uid()) and private.is_member(private.challenge_circle(challenge_id)));
create policy "leave" on public.challenge_participants for delete to authenticated using (user_id = (select auth.uid()));
-- Each person reads only their own contributions. The group sees one total, so nobody can be ranked.
create policy "own contributions" on public.challenge_entries for select to authenticated using (user_id = (select auth.uid()));
create policy "add own contribution" on public.challenge_entries for insert to authenticated with check (user_id = (select auth.uid()) and private.is_member(private.challenge_circle(challenge_id)));
create policy "edit own contribution" on public.challenge_entries for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and private.is_member(private.challenge_circle(challenge_id)));
create policy "remove own contribution" on public.challenge_entries for delete to authenticated using (user_id = (select auth.uid()));

create function private.check_challenge_date() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.challenges c where c.id = new.challenge_id and new.local_date between c.starts_on and c.ends_on and new.local_date <= current_date + 1) then
    raise exception 'That day is outside the challenge.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger in_range before insert or update on public.challenge_entries for each row execute function private.check_challenge_date();

create function private.limit_writes() returns trigger language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  execute format('select count(*) from public.%I where author_id = $1 and created_at > now() - interval ''1 hour''', tg_table_name) into n using auth.uid();
  if n >= tg_argv[0]::integer then
    raise exception 'You have posted a lot in the last hour. Try again later.' using errcode = 'PT429';
  end if;
  return new;
end $$;
create trigger limit_posts before insert on public.posts for each row execute function private.limit_writes('30');
create trigger limit_comments before insert on public.comments for each row execute function private.limit_writes('120');

alter publication supabase_realtime add table public.posts, public.comments, public.post_likes;

-- Actions that need more than row access. Each one checks the caller itself.
create function public.create_circle(p_name text, p_description text default '', p_theme text default 'becoming', p_approval boolean default false)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if (select count(*) from public.circle_members where user_id = me and role = 'owner') >= 20 then
    raise exception 'You already own 20 circles.' using errcode = 'check_violation';
  end if;
  insert into public.circles (name, description, theme, approval_required, created_by) values (btrim(p_name), btrim(p_description), p_theme, p_approval, me) returning id into c;
  insert into public.circle_members (circle_id, user_id, role) values (c, me, 'owner');
  return c;
end $$;

-- Returns the code once. Only its hash is stored, so a lost code is replaced, not recovered.
create function public.create_invite(p_circle uuid, p_days integer default 7, p_max_uses integer default 10)
returns text language plpgsql security definer set search_path = '' as $$
declare alphabet constant text := 'ABCDEFGHJKMNPQRSTVWXYZ23456789AB'; raw bytea := extensions.gen_random_bytes(10); code text := ''; i integer;
begin
  if not private.is_admin(p_circle) or not private.is_open(p_circle) then raise exception 'Only a circle admin can invite people.' using errcode = '42501'; end if;
  for i in 0..9 loop code := code || substr(alphabet, (get_byte(raw, i) & 31) + 1, 1); end loop;
  insert into public.circle_invites (circle_id, code_hash, hint, created_by, expires_at, max_uses)
  values (p_circle, extensions.digest(code, 'sha256'), right(code, 2), auth.uid(), now() + make_interval(days => least(greatest(p_days, 1), 30)), p_max_uses);
  return left(code, 5) || '-' || right(code, 5);
end $$;

create function public.revoke_invite(p_invite uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.circle_invites set revoked_at = now() where id = p_invite and revoked_at is null and private.is_admin(circle_id);
  if not found then raise exception 'That invitation is already closed.' using errcode = '42501'; end if;
end $$;

-- Failures come back as a result, not an exception: an exception would roll back the attempt counter.
create function public.join_circle(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); v public.circle_invites; c public.circles; existing text; st text;
begin
  if me is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 1));
  if (select count(*) from private.join_attempts where user_id = me and at > now() - interval '1 hour') >= 10 then
    return jsonb_build_object('status', 'rate_limited');
  end if;
  insert into private.join_attempts (user_id) values (me);
  delete from private.join_attempts where user_id = me and at < now() - interval '1 day';
  select * into v from public.circle_invites
    where code_hash = extensions.digest(upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')), 'sha256')
      and revoked_at is null and expires_at > now() and uses < max_uses for update;
  if v.id is null then return jsonb_build_object('status', 'invalid'); end if;
  select * into c from public.circles where id = v.circle_id and archived_at is null;
  if c.id is null then return jsonb_build_object('status', 'invalid'); end if;
  select status into existing from public.circle_members where circle_id = c.id and user_id = me;
  if existing is not null then
    return jsonb_build_object('status', case existing when 'active' then 'already_member' else 'pending' end, 'circle_id', c.id, 'name', c.name);
  end if;
  st := case when c.approval_required then 'pending' else 'active' end;
  insert into public.circle_members (circle_id, user_id, status) values (c.id, me, st);
  update public.circle_invites set uses = uses + 1 where id = v.id;
  return jsonb_build_object('status', case st when 'active' then 'joined' else 'pending' end, 'circle_id', c.id, 'name', c.name);
end $$;

create function public.decide_join_request(p_circle uuid, p_user uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(p_circle) then raise exception 'Only a circle admin can do this.' using errcode = '42501'; end if;
  if p_accept then update public.circle_members set status = 'active', joined_at = now() where circle_id = p_circle and user_id = p_user and status = 'pending';
  else delete from public.circle_members where circle_id = p_circle and user_id = p_user and status = 'pending'; end if;
end $$;

create function private.drop_member(p_circle uuid, p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
declare was text; heir uuid;
begin
  delete from public.challenge_participants cp using public.challenges ch where ch.id = cp.challenge_id and ch.circle_id = p_circle and cp.user_id = p_user;
  delete from public.circle_members where circle_id = p_circle and user_id = p_user returning role into was;
  if was = 'owner' then
    select user_id into heir from public.circle_members where circle_id = p_circle and status = 'active' order by (role = 'admin') desc, joined_at limit 1;
    if heir is null then delete from public.circles where id = p_circle;
    else update public.circle_members set role = 'owner' where circle_id = p_circle and user_id = heir; end if;
  end if;
end $$;
revoke execute on function private.drop_member from authenticated;

create function public.leave_circle(p_circle uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  perform private.drop_member(p_circle, auth.uid());
end $$;

create function public.remove_member(p_circle uuid, p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(p_circle) or p_user = auth.uid()
     or exists (select 1 from public.circle_members where circle_id = p_circle and user_id = p_user and role = 'owner')
  then raise exception 'You can''t remove this person.' using errcode = '42501'; end if;
  perform private.drop_member(p_circle, p_user);
end $$;

create function public.set_member_role(p_circle uuid, p_user uuid, p_role text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.circle_members where circle_id = p_circle and user_id = auth.uid() and role = 'owner')
     or p_user = auth.uid() or p_role not in ('admin','member')
  then raise exception 'Only the circle owner can change roles.' using errcode = '42501'; end if;
  update public.circle_members set role = p_role where circle_id = p_circle and user_id = p_user and status = 'active';
end $$;

create function public.delete_circle(p_circle uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.circle_members where circle_id = p_circle and user_id = auth.uid() and role = 'owner')
  then raise exception 'Only the circle owner can delete it.' using errcode = '42501'; end if;
  delete from public.circles where id = p_circle;
end $$;

create function public.pin_post(p_post uuid, p_pinned boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin(private.post_circle(p_post)) then raise exception 'Only a circle admin can pin posts.' using errcode = '42501'; end if;
  update public.posts set pinned_at = case when p_pinned then now() end where id = p_post;
end $$;

create function public.challenge_totals(p_circle uuid) returns table (challenge_id uuid, group_total numeric, my_total numeric, participants bigint)
language sql stable security definer set search_path = '' as $$
  select c.id,
    coalesce((select sum(e.value) from public.challenge_entries e where e.challenge_id = c.id), 0),
    coalesce((select sum(e.value) from public.challenge_entries e where e.challenge_id = c.id and e.user_id = auth.uid()), 0),
    (select count(*) from public.challenge_participants p where p.challenge_id = c.id)
  from public.challenges c where c.circle_id = p_circle and private.is_member(p_circle);
$$;

-- Removes the login and, through cascades, every row that belongs to it. Circles pass to the next member.
create function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  for c in select circle_id from public.circle_members where user_id = me loop perform private.drop_member(c, me); end loop;
  delete from auth.users where id = me;
end $$;

grant execute on all functions in schema public to authenticated;
grant execute on function private.is_member, private.is_admin, private.is_open, private.blocked_with, private.can_see_profile, private.post_circle, private.can_see_post, private.challenge_circle to authenticated;
revoke execute on all functions in schema public from anon, public;
revoke execute on all functions in schema private from anon, public;

-- Nobody signs up with an email. A code from someone inside lets a person in, and a personal key brings them back.
-- The app makes up an address for each person (p-xxxxxx@people.invalid) because the login service needs one. Nothing is ever sent to it.

create table private.start_codes (
  code_hash bytea primary key,
  expires_at timestamptz not null,
  used_at timestamptz
);
revoke all on private.start_codes from anon, authenticated, public;
-- Only the functions here use these tables. With no policies, everyone else is refused twice over.
alter table private.start_codes enable row level security;
alter table private.join_attempts enable row level security;

create function private.random_text(p_length integer) returns text language plpgsql volatile set search_path = '' as $$
declare alphabet constant text := 'ABCDEFGHJKMNPQRSTVWXYZ23456789AB'; raw bytea := extensions.gen_random_bytes(p_length); out text := '';
begin
  for i in 0..p_length - 1 loop out := out || substr(alphabet, (get_byte(raw, i) & 31) + 1, 1); end loop;
  return out;
end $$;

create function private.code_hash(p_code text) returns bytea language sql immutable set search_path = '' as $$
  select extensions.digest(upper(regexp_replace(p_code, '[^A-Za-z0-9]', '', 'g')), 'sha256');
$$;

-- The only way to make an account. It runs inside the sign-up itself, so without a working code no account exists,
-- and two people can not use the last place of one code.
create or replace function private.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare h bytea := private.code_hash(new.raw_user_meta_data ->> 'code'); v record;
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data ->> 'display_name'), 40), ''), 'New member'));
  update private.start_codes set used_at = now() where code_hash = h and used_at is null and expires_at > now();
  if not found then
    select i.id, i.circle_id, c.approval_required into v from public.circle_invites i join public.circles c on c.id = i.circle_id
      where i.code_hash = h and i.revoked_at is null and i.expires_at > now() and i.uses < i.max_uses and c.archived_at is null
      for update of i;
    if v.id is null then raise exception 'A working invitation code is needed to join.' using errcode = '42501'; end if;
    insert into public.circle_members (circle_id, user_id, status) values (v.circle_id, new.id, case when v.approval_required then 'pending' else 'active' end);
    update public.circle_invites set uses = uses + 1 where id = v.id;
  end if;
  return new;
end $$;

-- The code may still work for others, so it is not kept with the person's details. The login service updates the row at the end of every sign-up.
create function private.forget_code() returns trigger language plpgsql set search_path = '' as $$
begin
  new.raw_user_meta_data := new.raw_user_meta_data - 'code';
  return new;
end $$;
create trigger on_auth_user_updated before update on auth.users for each row when (new.raw_user_meta_data ? 'code') execute function private.forget_code();

-- Lets the join screen say "that code does not work" before it makes an account. A code has about 10^15 possible values.
create function public.check_code(p_code text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select jsonb_build_object('status', 'ok') from private.start_codes where code_hash = private.code_hash(p_code) and used_at is null and expires_at > now()),
    (select jsonb_build_object('status', 'ok', 'circle', c.name, 'approval', c.approval_required) from public.circle_invites i join public.circles c on c.id = i.circle_id
      where i.code_hash = private.code_hash(p_code) and i.revoked_at is null and i.expires_at > now() and i.uses < i.max_uses and c.archived_at is null),
    jsonb_build_object('status', 'invalid'));
$$;
revoke execute on function public.check_code from public;
grant execute on function public.check_code to anon, authenticated;

-- New circles ask an admin before anyone gets in, unless the person who makes the circle turns that off.
create or replace function public.create_circle(p_name text, p_description text default '', p_theme text default 'becoming', p_approval boolean default true)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'Sign in first.' using errcode = '42501'; end if;
  if (select count(*) from public.circle_members where user_id = me and role = 'owner') >= 20 then
    raise exception 'You already own 20 circles.' using errcode = 'check_violation';
  end if;
  insert into public.circles (name, description, theme, approval_required, created_by) values (btrim(p_name), btrim(p_description), p_theme, p_approval, me) returning id into c;
  insert into public.circle_members (circle_id, user_id, role) values (c, me, 'owner');
  return c;
end $$;

-- The two functions below are for whoever runs the server. The app can not reach them; they are run in Supabase's SQL Editor.

-- select private.first_code();
create function private.first_code() returns text language plpgsql security definer set search_path = '' as $$
declare code text := private.random_text(10);
begin
  insert into private.start_codes (code_hash, expires_at) values (private.code_hash(code), now() + interval '7 days');
  return left(code, 5) || '-' || right(code, 5);
end $$;

-- select private.new_key_for('Name');  For someone who lost both their phone and their key. Their old key and old phone stop working.
create function private.new_key_for(p_name text) returns text language plpgsql security definer set search_path = '' as $$
declare who uuid; n integer; address text; key text;
begin
  select count(*) into n from public.profiles where lower(display_name) = lower(btrim(p_name));
  if n <> 1 then raise exception '% people are called "%". Everyone here: %', n, p_name, (select string_agg(display_name, ', ' order by display_name) from public.profiles); end if;
  select u.id, u.email into who, address from public.profiles p join auth.users u on u.id = p.id where lower(p.display_name) = lower(btrim(p_name));
  key := upper(substr(address, 3, 6)) || private.random_text(14);
  update auth.users set encrypted_password = extensions.crypt(key, extensions.gen_salt('bf', 10)), updated_at = now() where id = who;
  delete from auth.sessions where user_id = who;
  return substr(key, 1, 5) || '-' || substr(key, 6, 5) || '-' || substr(key, 11, 5) || '-' || substr(key, 16, 5);
end $$;

revoke execute on all functions in schema private from anon, public;
revoke execute on function private.random_text, private.code_hash, private.first_code, private.new_key_for, private.handle_new_user from authenticated;

-- Remembers what has been applied, so the Supabase command line tool can take over later.
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);
alter table supabase_migrations.schema_migrations enable row level security;
insert into supabase_migrations.schema_migrations (version, name) values ('20261228000001', 'personal'), ('20261228000002', 'circles'), ('20261228000003', 'functions'), ('20261228000004', 'join_with_a_code');
commit;

select private.first_code() as "your first code";
