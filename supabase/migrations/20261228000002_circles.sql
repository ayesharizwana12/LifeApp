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
