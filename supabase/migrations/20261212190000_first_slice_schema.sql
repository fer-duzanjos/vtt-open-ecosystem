-- First vertical slice: campaigns, memberships, characters, scenes, tokens and scene events.
-- Contract: docs/36-first-slice-data-persistence-contract.md (PR #20) and ADR 001 (PR #19).
--
-- Security model
-- * Every table has RLS enabled and clients get SELECT only. All writes go through the
--   command functions in the next migration, which derive the actor from auth.uid().
-- * Anonymous users get no table or function access.
-- * Helpers that read memberships run as SECURITY DEFINER in the non-exposed app_private
--   schema with an empty search_path so RLS policies never recurse.

create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  status text not null default 'active' check (status in ('active', 'archived')),
  default_ruleset_id text not null check (default_ruleset_id in ('dnd5e-2014', 'dnd5e-2024')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index campaigns_owner_user_id_idx on public.campaigns (owner_user_id);

create table public.campaign_memberships (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id),
  user_id uuid not null references auth.users (id),
  role text not null check (role in ('gm', 'player')),
  status text not null check (status in ('invited', 'active', 'suspended')),
  invited_by uuid references auth.users (id),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, user_id),
  check (status <> 'active' or joined_at is not null)
);
create index campaign_memberships_user_id_idx on public.campaign_memberships (user_id);

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id),
  created_by uuid not null references auth.users (id),
  -- One controller per character. The composite key proves the controller belongs to this campaign.
  controller_user_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  ruleset_id text not null check (ruleset_id in ('dnd5e-2014', 'dnd5e-2024')),
  rules_schema_version integer not null default 1 check (rules_schema_version = 1),
  rules_data jsonb not null default '{}'::jsonb
    check (jsonb_typeof(rules_data) = 'object' and octet_length(rules_data::text) <= 65536),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, campaign_id),
  foreign key (campaign_id, controller_user_id)
    references public.campaign_memberships (campaign_id, user_id)
);
create index characters_campaign_id_idx on public.characters (campaign_id);
create index characters_controller_idx on public.characters (campaign_id, controller_user_id);

-- Coordinates use scene units with the origin at the top-left corner of the scene.
-- A token occupies [x, x + width] x [y, y + height] and must stay inside the scene.
create table public.scenes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  width double precision not null check (width > 0 and width <= 10000),
  height double precision not null check (height > 0 and height <= 10000),
  grid_size double precision not null default 1 check (grid_size > 0 and grid_size <= 1000),
  revision bigint not null default 0 check (revision >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, campaign_id)
);
create index scenes_campaign_id_idx on public.scenes (campaign_id);

create table public.tokens (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  scene_id uuid not null,
  character_id uuid,
  actor_kind text not null check (actor_kind in ('character', 'independent')),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  x double precision not null check (x >= 0 and x <= 10000),
  y double precision not null check (y >= 0 and y <= 10000),
  width double precision not null check (width > 0 and width <= 1000),
  height double precision not null check (height > 0 and height <= 1000),
  rotation double precision not null default 0 check (rotation >= 0 and rotation < 360),
  visible_to_players boolean not null default true,
  revision bigint not null default 0 check (revision >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((actor_kind = 'character') = (character_id is not null)),
  foreign key (scene_id, campaign_id) references public.scenes (id, campaign_id),
  foreign key (character_id, campaign_id) references public.characters (id, campaign_id)
);
create index tokens_scene_id_idx on public.tokens (scene_id);
create index tokens_campaign_id_idx on public.tokens (campaign_id);
create index tokens_character_id_idx on public.tokens (character_id);

-- Append-only accepted state transitions. One event per scene revision.
create table public.scene_events (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null,
  scene_id uuid not null,
  revision bigint not null check (revision > 0),
  actor_user_id uuid not null references auth.users (id),
  command_id uuid,
  event_type text not null check (event_type in ('token.placed', 'token.moved')),
  audience text not null check (audience in ('all', 'gm')),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 8192),
  created_at timestamptz not null default now(),
  unique (scene_id, revision),
  unique (actor_user_id, command_id),
  foreign key (scene_id, campaign_id) references public.scenes (id, campaign_id)
);
create index scene_events_campaign_id_idx on public.scene_events (campaign_id);

-- ---------------------------------------------------------------------------
-- Authorization helpers (non-exposed schema)
-- ---------------------------------------------------------------------------

create function app_private.is_active_member(target_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.campaign_memberships m
    where m.campaign_id = target_campaign_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create function app_private.is_campaign_gm(target_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.campaign_memberships m
    where m.campaign_id = target_campaign_id
      and m.user_id = (select auth.uid())
      and m.role = 'gm'
      and m.status = 'active'
  );
$$;

create function app_private.has_pending_invitation(target_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.campaign_memberships m
    where m.campaign_id = target_campaign_id
      and m.user_id = (select auth.uid())
      and m.status = 'invited'
  );
$$;

-- True when the current user and target_user_id are both active members of one campaign.
create function app_private.shares_active_campaign(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.campaign_memberships mine
    join public.campaign_memberships theirs on theirs.campaign_id = mine.campaign_id
    where mine.user_id = (select auth.uid())
      and mine.status = 'active'
      and theirs.user_id = target_user_id
      and theirs.status in ('active', 'invited')
  );
$$;

revoke all on function app_private.is_active_member(uuid) from public;
revoke all on function app_private.is_campaign_gm(uuid) from public;
revoke all on function app_private.has_pending_invitation(uuid) from public;
revoke all on function app_private.shares_active_campaign(uuid) from public;
grant execute on function app_private.is_active_member(uuid) to authenticated;
grant execute on function app_private.is_campaign_gm(uuid) to authenticated;
grant execute on function app_private.has_pending_invitation(uuid) to authenticated;
grant execute on function app_private.shares_active_campaign(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Profiles are created with the auth user.
-- ---------------------------------------------------------------------------

create function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text := btrim(coalesce(new.raw_user_meta_data ->> 'display_name', ''));
begin
  if char_length(requested_name) not between 1 and 80 then
    requested_name := 'Adventurer';
  end if;
  insert into public.profiles (user_id, display_name) values (new.id, requested_name);
  return new;
end;
$$;
revoke all on function app_private.handle_new_user() from public, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Grants: clients read through RLS; they never write tables directly.
-- ---------------------------------------------------------------------------

revoke all on table
  public.profiles,
  public.campaigns,
  public.campaign_memberships,
  public.characters,
  public.scenes,
  public.tokens,
  public.scene_events
from public, anon, authenticated;

grant select on table
  public.profiles,
  public.campaigns,
  public.campaign_memberships,
  public.characters,
  public.scenes,
  public.tokens,
  public.scene_events
to authenticated;

-- A user may rename themselves; every other change goes through a command function.
grant update (display_name) on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_memberships enable row level security;
alter table public.characters enable row level security;
alter table public.scenes enable row level security;
alter table public.tokens enable row level security;
alter table public.scene_events enable row level security;

create policy profiles_select_self_or_co_member on public.profiles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select app_private.shares_active_campaign(user_id)));

create policy profiles_update_self on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy campaigns_select_member_or_invited on public.campaigns
  for select to authenticated
  using ((select app_private.is_active_member(id)) or (select app_private.has_pending_invitation(id)));

create policy memberships_select_own_or_roster on public.campaign_memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or (select app_private.is_active_member(campaign_id)));

create policy characters_select_member on public.characters
  for select to authenticated
  using ((select app_private.is_active_member(campaign_id)));

create policy scenes_select_member on public.scenes
  for select to authenticated
  using ((select app_private.is_active_member(campaign_id)));

create policy tokens_select_visible on public.tokens
  for select to authenticated
  using (
    (select app_private.is_active_member(campaign_id))
    and (visible_to_players or (select app_private.is_campaign_gm(campaign_id)))
  );

create policy scene_events_select_audience on public.scene_events
  for select to authenticated
  using (
    (select app_private.is_active_member(campaign_id))
    and (audience = 'all' or (select app_private.is_campaign_gm(campaign_id)))
  );
