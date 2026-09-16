-- Co-member profile visibility
create policy "members read co-member profiles" on public.profiles
for select using (
  exists (
    select 1 from public.org_members m
    where m.user_id = profiles.id
      and m.organization_id in (select public.current_org_ids())
  )
);

-- ============ TEAMS ============
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  branch_id uuid references public.branches(id) on delete set null,
  name text not null,
  description text,
  lead_user_id uuid references auth.users(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index teams_org_name_key on public.teams (organization_id, lower(name));

create table public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

grant select, insert, update, delete on public.teams to authenticated;
grant all on public.teams to service_role;
grant select, insert, update, delete on public.team_members to authenticated;
grant all on public.team_members to service_role;

alter table public.teams enable row level security;
alter table public.team_members enable row level security;

create policy "members read teams" on public.teams for select
using (organization_id in (select public.current_org_ids()));
create policy "user managers write teams" on public.teams for insert
with check (public.has_permission(auth.uid(), organization_id, 'user.manage'));
create policy "user managers update teams" on public.teams for update
using (public.has_permission(auth.uid(), organization_id, 'user.manage'))
with check (public.has_permission(auth.uid(), organization_id, 'user.manage'));
create policy "user managers delete teams" on public.teams for delete
using (public.has_permission(auth.uid(), organization_id, 'user.manage'));

create policy "members read team members" on public.team_members for select
using (exists (select 1 from public.teams t where t.id = team_members.team_id
  and t.organization_id in (select public.current_org_ids())));
create policy "user managers add team members" on public.team_members for insert
with check (exists (select 1 from public.teams t where t.id = team_members.team_id
  and public.has_permission(auth.uid(), t.organization_id, 'user.manage')));
create policy "user managers remove team members" on public.team_members for delete
using (exists (select 1 from public.teams t where t.id = team_members.team_id
  and public.has_permission(auth.uid(), t.organization_id, 'user.manage')));

-- ============ INTEGRATIONS ============
create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  provider text not null,
  is_connected boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  connected_at timestamptz,
  connected_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index integrations_org_provider_key on public.integrations (organization_id, provider);
grant select, insert, update, delete on public.integrations to authenticated;
grant all on public.integrations to service_role;
alter table public.integrations enable row level security;
create policy "members read integrations" on public.integrations for select
using (organization_id in (select public.current_org_ids()));
create policy "settings managers write integrations" on public.integrations for insert
with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "settings managers update integrations" on public.integrations for update
using (public.has_permission(auth.uid(), organization_id, 'settings.manage'))
with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));

-- ============ API KEYS ============
create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  environment text not null default 'live' check (environment in ('live','test')),
  key_prefix text not null,
  key_hash text not null,
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
grant select, update on public.api_keys to authenticated;
grant all on public.api_keys to service_role;
alter table public.api_keys enable row level security;
create policy "settings managers read api keys" on public.api_keys for select
using (public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "settings managers revoke api keys" on public.api_keys for update
using (public.has_permission(auth.uid(), organization_id, 'settings.manage'))
with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));

-- ============ WEBHOOKS ============
create table public.webhooks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  target_url text not null,
  events text[] not null default '{}',
  secret text not null default encode(gen_random_bytes(16), 'hex'),
  is_active boolean not null default true,
  last_delivery_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.webhooks to authenticated;
grant all on public.webhooks to service_role;
alter table public.webhooks enable row level security;
create policy "settings managers read webhooks" on public.webhooks for select
using (public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "settings managers write webhooks" on public.webhooks for insert
with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "settings managers update webhooks" on public.webhooks for update
using (public.has_permission(auth.uid(), organization_id, 'settings.manage'))
with check (public.has_permission(auth.uid(), organization_id, 'settings.manage'));
create policy "settings managers delete webhooks" on public.webhooks for delete
using (public.has_permission(auth.uid(), organization_id, 'settings.manage'));

-- ============ ROLE / MEMBER RPCs ============
create or replace function public.create_role(_org uuid, _name text, _description text default null, _copy_from uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare _id uuid; _slug text;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage roles';
  end if;
  if coalesce(btrim(_name),'') = '' then raise exception 'Role name is required'; end if;
  _slug := regexp_replace(lower(btrim(_name)), '[^a-z0-9]+', '-', 'g');
  insert into roles (organization_id, name, slug, description, is_system)
  values (_org, btrim(_name), _slug, _description, false)
  returning id into _id;
  if _copy_from is not null then
    insert into role_permissions (role_id, permission_code)
    select _id, rp.permission_code from role_permissions rp
    join roles r on r.id = rp.role_id
    where rp.role_id = _copy_from and r.organization_id = _org;
  end if;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'role.create', 'roles', _id, jsonb_build_object('name', btrim(_name)));
  return _id;
end $$;

create or replace function public.set_role_permissions(_org uuid, _role uuid, _codes text[])
returns void language plpgsql security definer set search_path = public as $$
declare _is_system boolean;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage roles';
  end if;
  select is_system into _is_system from roles where id = _role and organization_id = _org;
  if _is_system is null then raise exception 'Role not found'; end if;
  if _is_system then raise exception 'Standard roles cannot be edited'; end if;
  if exists (select 1 from unnest(coalesce(_codes,'{}'::text[])) c
             where c not in (select code from permissions)) then
    raise exception 'Unknown permission code';
  end if;
  delete from role_permissions where role_id = _role;
  insert into role_permissions (role_id, permission_code)
  select _role, c from unnest(coalesce(_codes,'{}'::text[])) c;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'role.permissions', 'roles', _role, jsonb_build_object('codes', to_jsonb(_codes)));
end $$;

create or replace function public.set_member_role(_org uuid, _member uuid, _role uuid)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage users';
  end if;
  select user_id into _uid from org_members where id = _member and organization_id = _org;
  if _uid is null then raise exception 'Member not found'; end if;
  if _uid = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if not exists (select 1 from roles where id = _role and organization_id = _org) then
    raise exception 'Role not found';
  end if;
  update org_members set role_id = _role, updated_at = now() where id = _member;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), 'member.role', 'org_members', _member, jsonb_build_object('role_id', _role));
end $$;

create or replace function public.set_member_active(_org uuid, _member uuid, _active boolean)
returns void language plpgsql security definer set search_path = public as $$
declare _uid uuid;
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage users';
  end if;
  select user_id into _uid from org_members where id = _member and organization_id = _org;
  if _uid is null then raise exception 'Member not found'; end if;
  if _uid = auth.uid() then raise exception 'You cannot deactivate yourself'; end if;
  update org_members set is_active = _active, updated_at = now() where id = _member;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id, new_data)
  values (_org, auth.uid(), case when _active then 'member.activate' else 'member.deactivate' end,
          'org_members', _member, jsonb_build_object('is_active', _active));
end $$;

create or replace function public.set_member_branch(_org uuid, _member uuid, _branch uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_permission(auth.uid(), _org, 'user.manage') then
    raise exception 'Not allowed to manage users';
  end if;
  if _branch is not null and not exists (select 1 from branches where id = _branch and organization_id = _org) then
    raise exception 'Branch not found';
  end if;
  update org_members set branch_id = _branch, updated_at = now()
  where id = _member and organization_id = _org;
end $$;

-- ============ API KEY RPCs ============
create or replace function public.create_api_key(_org uuid, _name text, _environment text default 'live')
returns text language plpgsql security definer set search_path = public as $$
declare _key text; _prefix text;
begin
  if not has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'Not allowed to manage API keys';
  end if;
  if _environment not in ('live','test') then raise exception 'Invalid environment'; end if;
  _prefix := 'tm_' || _environment || '_' || substr(encode(gen_random_bytes(4), 'hex'), 1, 4);
  _key := _prefix || encode(gen_random_bytes(20), 'hex');
  insert into api_keys (organization_id, name, environment, key_prefix, key_hash, created_by)
  values (_org, coalesce(nullif(btrim(_name),''),'API key'), _environment, _prefix,
          encode(sha256(_key::bytea), 'hex'), auth.uid());
  insert into audit_logs (organization_id, user_id, action, entity_type, new_data)
  values (_org, auth.uid(), 'api_key.create', 'api_keys', jsonb_build_object('name', _name, 'environment', _environment));
  return _key;
end $$;

create or replace function public.revoke_api_key(_org uuid, _key_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_permission(auth.uid(), _org, 'settings.manage') then
    raise exception 'Not allowed to manage API keys';
  end if;
  update api_keys set revoked_at = now()
  where id = _key_id and organization_id = _org and revoked_at is null;
  insert into audit_logs (organization_id, user_id, action, entity_type, entity_id)
  values (_org, auth.uid(), 'api_key.revoke', 'api_keys', _key_id);
end $$;

revoke all on function public.create_role(uuid, text, text, uuid) from public, anon;
revoke all on function public.set_role_permissions(uuid, uuid, text[]) from public, anon;
revoke all on function public.set_member_role(uuid, uuid, uuid) from public, anon;
revoke all on function public.set_member_active(uuid, uuid, boolean) from public, anon;
revoke all on function public.set_member_branch(uuid, uuid, uuid) from public, anon;
revoke all on function public.create_api_key(uuid, text, text) from public, anon;
revoke all on function public.revoke_api_key(uuid, uuid) from public, anon;
grant execute on function public.create_role(uuid, text, text, uuid) to authenticated;
grant execute on function public.set_role_permissions(uuid, uuid, text[]) to authenticated;
grant execute on function public.set_member_role(uuid, uuid, uuid) to authenticated;
grant execute on function public.set_member_active(uuid, uuid, boolean) to authenticated;
grant execute on function public.set_member_branch(uuid, uuid, uuid) to authenticated;
grant execute on function public.create_api_key(uuid, text, text) to authenticated;
grant execute on function public.revoke_api_key(uuid, uuid) to authenticated;