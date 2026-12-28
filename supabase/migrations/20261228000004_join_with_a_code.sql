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
