-- Week 1: invitation links, per-character rulesets and profile names from Discord.
--
-- * Invitation links: the GM creates a link that any signed-in user can use to join the
--   campaign as a player. Only a SHA-256 hash of the token is stored, so the raw token
--   exists only in the link the GM shares. Links expire and can be revoked.
-- * Rulesets: the group mixes D&D 2014 and 2024, so each character now records its own
--   ruleset. The campaign ruleset is only the default for new characters.
-- * Profiles: Discord sign-ins store the user's name under full_name/name and a picture
--   under avatar_url. New profiles now use them.

-- ---------------------------------------------------------------------------
-- Invitation links
-- ---------------------------------------------------------------------------

create table public.campaign_invite_links (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns (id),
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  created_by uuid not null references auth.users (id),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  use_count integer not null default 0 check (use_count >= 0),
  created_at timestamptz not null default now()
);
create index campaign_invite_links_campaign_id_idx on public.campaign_invite_links (campaign_id);

revoke all on table public.campaign_invite_links from public, anon, authenticated;
grant select (id, campaign_id, created_by, expires_at, revoked_at, use_count, created_at)
  on table public.campaign_invite_links to authenticated;

alter table public.campaign_invite_links enable row level security;

create policy invite_links_select_gm on public.campaign_invite_links
  for select to authenticated
  using ((select app_private.is_campaign_gm(campaign_id)));

create function app_private.hash_invite_token(p_token text)
returns bytea
language sql
immutable
set search_path = ''
as $$ select sha256(convert_to(coalesce(p_token, ''), 'UTF8')); $$;

-- Returns the raw token once. 64 hex characters from two random UUIDs (244 random bits).
create function app_private.create_campaign_invite_link(p_campaign_id uuid, p_valid_hours integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  raw_token text;
  hours integer := coalesce(p_valid_hours, 168);
  new_link public.campaign_invite_links%rowtype;
begin
  perform app_private.require_gm(p_campaign_id, actor);
  if hours < 1 or hours > 720 then
    raise exception 'INVALID_INVITE' using errcode = 'P0001';
  end if;

  raw_token := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.campaign_invite_links (campaign_id, token_hash, created_by, expires_at)
  values (p_campaign_id, app_private.hash_invite_token(raw_token), actor, now() + make_interval(hours => hours))
  returning * into new_link;

  return jsonb_build_object('linkId', new_link.id, 'token', raw_token, 'expiresAt', new_link.expires_at);
end;
$$;

create function app_private.revoke_campaign_invite_link(p_link_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  link_campaign uuid;
begin
  select l.campaign_id into link_campaign from public.campaign_invite_links l where l.id = p_link_id;
  if link_campaign is null or not app_private.is_campaign_gm(link_campaign) then
    raise exception 'INVITE_NOT_FOUND' using errcode = 'P0001';
  end if;
  perform app_private.require_gm(link_campaign, actor);

  update public.campaign_invite_links set revoked_at = coalesce(revoked_at, now()) where id = p_link_id;
end;
$$;

-- What a signed-in user sees before joining: the campaign name and whether they are already in it.
-- An unknown, expired or revoked token gives INVITE_NOT_FOUND without saying which.
create function app_private.get_invite_preview(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  link public.campaign_invite_links%rowtype;
  campaign public.campaigns%rowtype;
  membership_status text;
begin
  select * into link
  from public.campaign_invite_links l
  where l.token_hash = app_private.hash_invite_token(p_token)
    and l.revoked_at is null
    and l.expires_at > now();
  if not found then
    raise exception 'INVITE_NOT_FOUND' using errcode = 'P0001';
  end if;

  select * into campaign from public.campaigns c where c.id = link.campaign_id;
  if campaign.status <> 'active' then
    raise exception 'INVITE_NOT_FOUND' using errcode = 'P0001';
  end if;

  select m.status into membership_status
  from public.campaign_memberships m
  where m.campaign_id = campaign.id and m.user_id = actor;

  return jsonb_build_object(
    'campaignId', campaign.id,
    'campaignName', campaign.name,
    'membershipStatus', membership_status
  );
end;
$$;

-- Joins as an active player. Existing active members just get the campaign id back; a pending
-- invitation by user id is accepted; suspended members cannot rejoin through a link.
create function app_private.join_campaign_with_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  link public.campaign_invite_links%rowtype;
  existing_status text;
begin
  select * into link
  from public.campaign_invite_links l
  where l.token_hash = app_private.hash_invite_token(p_token)
    and l.revoked_at is null
    and l.expires_at > now()
  for update;
  if not found or not exists (
    select 1 from public.campaigns c where c.id = link.campaign_id and c.status = 'active'
  ) then
    raise exception 'INVITE_NOT_FOUND' using errcode = 'P0001';
  end if;

  select m.status into existing_status
  from public.campaign_memberships m
  where m.campaign_id = link.campaign_id and m.user_id = actor
  for update;

  if existing_status = 'active' then
    return link.campaign_id;
  elsif existing_status = 'suspended' then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  elsif existing_status = 'invited' then
    update public.campaign_memberships
    set status = 'active', joined_at = now(), updated_at = now()
    where campaign_id = link.campaign_id and user_id = actor;
  else
    insert into public.campaign_memberships (campaign_id, user_id, role, status, invited_by, joined_at)
    values (link.campaign_id, actor, 'player', 'active', link.created_by, now());
  end if;

  update public.campaign_invite_links set use_count = use_count + 1 where id = link.id;
  return link.campaign_id;
end;
$$;

create function public.create_campaign_invite_link(p_campaign_id uuid, p_valid_hours integer default 168)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select app_private.create_campaign_invite_link(p_campaign_id, p_valid_hours); $$;

create function public.revoke_campaign_invite_link(p_link_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$ select app_private.revoke_campaign_invite_link(p_link_id); $$;

create function public.get_invite_preview(p_token text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$ select app_private.get_invite_preview(p_token); $$;

create function public.join_campaign_with_invite(p_token text)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select app_private.join_campaign_with_invite(p_token); $$;

-- ---------------------------------------------------------------------------
-- Per-character rulesets
-- ---------------------------------------------------------------------------

-- Same signature as before. A null ruleset uses the campaign default; any supported ruleset is
-- accepted otherwise, and unknown identifiers fail the table check as INVALID_CHARACTER.
create or replace function app_private.create_character(
  p_campaign_id uuid,
  p_name text,
  p_ruleset_id text,
  p_rules_data jsonb,
  p_controller_user_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  actor_role text := app_private.require_active_role(p_campaign_id, actor);
  ruleset text := p_ruleset_id;
  controller uuid;
  new_character_id uuid;
begin
  if ruleset is null then
    select c.default_ruleset_id into ruleset from public.campaigns c where c.id = p_campaign_id;
  end if;

  if actor_role = 'player' then
    if p_controller_user_id is not null and p_controller_user_id <> actor then
      raise exception 'FORBIDDEN' using errcode = 'P0001';
    end if;
    controller := actor;
  else
    controller := p_controller_user_id;
    if controller is not null and not exists (
      select 1 from public.campaign_memberships m
      where m.campaign_id = p_campaign_id
        and m.user_id = controller
        and m.role = 'player'
        and m.status = 'active'
    ) then
      raise exception 'INVALID_CONTROLLER' using errcode = 'P0001';
    end if;
  end if;

  insert into public.characters (campaign_id, created_by, controller_user_id, name, ruleset_id, rules_data)
  values (p_campaign_id, actor, controller, btrim(p_name), ruleset, coalesce(p_rules_data, '{}'::jsonb))
  returning id into new_character_id;

  return new_character_id;
exception
  when check_violation or not_null_violation then
    raise exception 'INVALID_CHARACTER' using errcode = 'P0001';
end;
$$;

-- Lets callers omit the ruleset to use the campaign default.
create or replace function public.create_character(
  p_campaign_id uuid,
  p_name text,
  p_ruleset_id text default null,
  p_rules_data jsonb default '{}'::jsonb,
  p_controller_user_id uuid default null
)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select app_private.create_character(p_campaign_id, p_name, p_ruleset_id, p_rules_data, p_controller_user_id); $$;

-- ---------------------------------------------------------------------------
-- Profiles from Discord metadata
-- ---------------------------------------------------------------------------

alter table public.profiles
  add column avatar_url text check (avatar_url is null or (char_length(avatar_url) <= 500 and avatar_url like 'https://%'));

create or replace function app_private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  requested_name text := btrim(coalesce(
    nullif(btrim(metadata ->> 'display_name'), ''),
    nullif(btrim(metadata -> 'custom_claims' ->> 'global_name'), ''),
    nullif(btrim(metadata ->> 'full_name'), ''),
    nullif(btrim(metadata ->> 'name'), ''),
    ''
  ));
  requested_avatar text := metadata ->> 'avatar_url';
begin
  if char_length(requested_name) not between 1 and 80 then
    requested_name := 'Aventureiro';
  end if;
  if requested_avatar is null or char_length(requested_avatar) > 500 or requested_avatar not like 'https://%' then
    requested_avatar := null;
  end if;
  insert into public.profiles (user_id, display_name, avatar_url) values (new.id, requested_name, requested_avatar);
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Execute grants
-- ---------------------------------------------------------------------------

revoke all on function
  app_private.hash_invite_token(text),
  app_private.create_campaign_invite_link(uuid, integer),
  app_private.revoke_campaign_invite_link(uuid),
  app_private.get_invite_preview(text),
  app_private.join_campaign_with_invite(text),
  public.create_campaign_invite_link(uuid, integer),
  public.revoke_campaign_invite_link(uuid),
  public.get_invite_preview(text),
  public.join_campaign_with_invite(text),
  public.create_character(uuid, text, text, jsonb, uuid)
from public, anon;

grant execute on function
  app_private.create_campaign_invite_link(uuid, integer),
  app_private.revoke_campaign_invite_link(uuid),
  app_private.get_invite_preview(text),
  app_private.join_campaign_with_invite(text),
  public.create_campaign_invite_link(uuid, integer),
  public.revoke_campaign_invite_link(uuid),
  public.get_invite_preview(text),
  public.join_campaign_with_invite(text),
  public.create_character(uuid, text, text, jsonb, uuid)
to authenticated;
