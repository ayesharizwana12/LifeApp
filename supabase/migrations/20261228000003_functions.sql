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
