-- First vertical slice: write commands and the scene snapshot read.
--
-- Clients call the public.* functions (exposed through the Data API as RPC). Each public
-- function is SECURITY INVOKER and delegates to a SECURITY DEFINER implementation in the
-- non-exposed app_private schema. Implementations derive the actor from auth.uid(), resolve
-- the role from persisted membership and ignore any identity supplied by the client.
--
-- Simple commands raise an exception whose message is a stable code (for example FORBIDDEN).
-- move_token returns a typed jsonb result instead, because conflicts carry current revisions.

create function app_private.require_user()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  if actor is null then
    raise exception 'NOT_AUTHENTICATED' using errcode = 'P0001';
  end if;
  return actor;
end;
$$;

-- Returns the actor's active role in an active campaign, or raises a stable code.
create function app_private.require_active_role(target_campaign_id uuid, actor uuid)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  member_role text;
  campaign_status text;
begin
  select m.role, c.status into member_role, campaign_status
  from public.campaign_memberships m
  join public.campaigns c on c.id = m.campaign_id
  where m.campaign_id = target_campaign_id
    and m.user_id = actor
    and m.status = 'active';

  if member_role is null then
    raise exception 'NOT_A_MEMBER' using errcode = 'P0001';
  end if;
  if campaign_status <> 'active' then
    raise exception 'CAMPAIGN_ARCHIVED' using errcode = 'P0001';
  end if;
  return member_role;
end;
$$;

create function app_private.require_gm(target_campaign_id uuid, actor uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if app_private.require_active_role(target_campaign_id, actor) <> 'gm' then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Campaigns and memberships
-- ---------------------------------------------------------------------------

create function app_private.create_campaign(p_name text, p_ruleset_id text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  new_campaign_id uuid;
begin
  insert into public.campaigns (owner_user_id, name, default_ruleset_id)
  values (actor, btrim(p_name), p_ruleset_id)
  returning id into new_campaign_id;

  insert into public.campaign_memberships (campaign_id, user_id, role, status, joined_at)
  values (new_campaign_id, actor, 'gm', 'active', now());

  return new_campaign_id;
exception
  when check_violation or not_null_violation then
    raise exception 'INVALID_CAMPAIGN' using errcode = 'P0001';
end;
$$;

-- Invitations are GM-controlled and addressed by user id, which the player shares with the GM.
-- Email lookup is intentionally not offered, so the command cannot be used to discover accounts.
create function app_private.invite_campaign_member(p_campaign_id uuid, p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  new_membership_id uuid;
begin
  perform app_private.require_gm(p_campaign_id, actor);

  insert into public.campaign_memberships (campaign_id, user_id, role, status, invited_by)
  values (p_campaign_id, p_user_id, 'player', 'invited', actor)
  returning id into new_membership_id;

  return new_membership_id;
exception
  when unique_violation then
    raise exception 'ALREADY_A_MEMBER' using errcode = 'P0001';
  when foreign_key_violation or not_null_violation then
    raise exception 'USER_NOT_FOUND' using errcode = 'P0001';
end;
$$;

create function app_private.accept_campaign_invitation(p_campaign_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
begin
  update public.campaign_memberships m
  set status = 'active', joined_at = now(), updated_at = now()
  from public.campaigns c
  where m.campaign_id = p_campaign_id
    and m.user_id = actor
    and m.status = 'invited'
    and c.id = m.campaign_id
    and c.status = 'active';

  if not found then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
  end if;
end;
$$;

-- Suspension revokes reads and writes at once. The campaign owner cannot be suspended, and
-- reactivation is a separate GM workflow that is not part of this slice.
create function app_private.suspend_campaign_member(p_campaign_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
begin
  perform app_private.require_gm(p_campaign_id, actor);

  if exists (select 1 from public.campaigns c where c.id = p_campaign_id and c.owner_user_id = p_user_id) then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;

  update public.campaign_memberships
  set status = 'suspended', updated_at = now()
  where campaign_id = p_campaign_id and user_id = p_user_id and status <> 'suspended';

  if not found then
    raise exception 'MEMBER_NOT_FOUND' using errcode = 'P0001';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Characters
-- ---------------------------------------------------------------------------

-- A character uses its campaign's ruleset so D&D 2014 and 2024 data never mix in one campaign.
-- Players always control the characters they create. A GM may leave the controller empty
-- (GM-run character) or assign an active player of the campaign.
create function app_private.create_character(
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
  campaign_ruleset text;
  controller uuid;
  new_character_id uuid;
begin
  select c.default_ruleset_id into campaign_ruleset from public.campaigns c where c.id = p_campaign_id;
  if p_ruleset_id is distinct from campaign_ruleset then
    raise exception 'RULESET_MISMATCH' using errcode = 'P0001';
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
  values (p_campaign_id, actor, controller, btrim(p_name), p_ruleset_id, coalesce(p_rules_data, '{}'::jsonb))
  returning id into new_character_id;

  return new_character_id;
exception
  when check_violation or not_null_violation then
    raise exception 'INVALID_CHARACTER' using errcode = 'P0001';
end;
$$;

-- ---------------------------------------------------------------------------
-- Scenes and tokens
-- ---------------------------------------------------------------------------

create function app_private.create_scene(
  p_campaign_id uuid,
  p_name text,
  p_width double precision,
  p_height double precision,
  p_grid_size double precision
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  new_scene_id uuid;
begin
  perform app_private.require_gm(p_campaign_id, actor);

  insert into public.scenes (campaign_id, name, width, height, grid_size)
  values (p_campaign_id, btrim(p_name), p_width, p_height, coalesce(p_grid_size, 1))
  returning id into new_scene_id;

  return new_scene_id;
exception
  when check_violation or not_null_violation then
    raise exception 'INVALID_SCENE' using errcode = 'P0001';
end;
$$;

-- True when a footprint lies fully inside the scene. NaN and infinities fail these comparisons.
create function app_private.footprint_fits(
  x double precision,
  y double precision,
  width double precision,
  height double precision,
  scene_width double precision,
  scene_height double precision
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    x >= 0 and y >= 0
    and width > 0 and height > 0
    and x + width <= scene_width
    and y + height <= scene_height,
    false
  );
$$;

create function app_private.place_token(
  p_campaign_id uuid,
  p_scene_id uuid,
  p_name text,
  p_x double precision,
  p_y double precision,
  p_width double precision,
  p_height double precision,
  p_character_id uuid,
  p_visible_to_players boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := app_private.require_user();
  scene_row public.scenes%rowtype;
  new_token public.tokens%rowtype;
  new_scene_revision bigint;
  visible boolean := coalesce(p_visible_to_players, true);
begin
  perform app_private.require_gm(p_campaign_id, actor);

  select * into scene_row
  from public.scenes s
  where s.id = p_scene_id and s.campaign_id = p_campaign_id
  for update;
  if not found then
    raise exception 'SCENE_NOT_FOUND' using errcode = 'P0001';
  end if;

  if not app_private.footprint_fits(p_x, p_y, p_width, p_height, scene_row.width, scene_row.height) then
    raise exception 'INVALID_DESTINATION' using errcode = 'P0001';
  end if;

  if p_character_id is not null and not exists (
    select 1 from public.characters c where c.id = p_character_id and c.campaign_id = p_campaign_id
  ) then
    raise exception 'CHARACTER_NOT_FOUND' using errcode = 'P0001';
  end if;

  insert into public.tokens (
    campaign_id, scene_id, character_id, actor_kind, name, x, y, width, height, visible_to_players
  )
  values (
    p_campaign_id, p_scene_id, p_character_id,
    case when p_character_id is null then 'independent' else 'character' end,
    btrim(p_name), p_x, p_y, p_width, p_height, visible
  )
  returning * into new_token;

  update public.scenes
  set revision = revision + 1, updated_at = now()
  where id = p_scene_id
  returning revision into new_scene_revision;

  insert into public.scene_events (campaign_id, scene_id, revision, actor_user_id, event_type, audience, payload)
  values (
    p_campaign_id, p_scene_id, new_scene_revision, actor, 'token.placed',
    case when visible then 'all' else 'gm' end,
    jsonb_build_object(
      'tokenId', new_token.id,
      'characterId', new_token.character_id,
      'name', new_token.name,
      'x', new_token.x,
      'y', new_token.y,
      'width', new_token.width,
      'height', new_token.height,
      'tokenRevision', new_token.revision,
      'sceneRevision', new_scene_revision
    )
  );

  return jsonb_build_object(
    'tokenId', new_token.id,
    'tokenRevision', new_token.revision,
    'sceneRevision', new_scene_revision
  );
exception
  when check_violation or not_null_violation then
    raise exception 'INVALID_TOKEN' using errcode = 'P0001';
end;
$$;

-- The authoritative token move. See section 5 of the first-slice data contract.
--
-- * p_command_id is generated once by the client and reused for retries. A retry returns
--   the original accepted result and never moves the token twice.
-- * p_expected_token_revision is required. p_expected_scene_revision is optional: when it is
--   given, any accepted change in the scene since that revision makes the move conflict.
-- * The scene row is locked before the token row, so concurrent moves serialize and only one
--   move can commit from a given expected revision.
-- * A hidden token is reported to players as TOKEN_NOT_FOUND so its existence is not revealed.
create function app_private.move_token(
  p_command_id uuid,
  p_campaign_id uuid,
  p_scene_id uuid,
  p_token_id uuid,
  p_expected_scene_revision bigint,
  p_expected_token_revision bigint,
  p_x double precision,
  p_y double precision
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid;
  actor_role text;
  scene_row public.scenes%rowtype;
  token_row public.tokens%rowtype;
  previous public.scene_events%rowtype;
  controller uuid;
  new_token_revision bigint;
  new_scene_revision bigint;
  new_event_id uuid;
begin
  begin
    actor := app_private.require_user();
    actor_role := app_private.require_active_role(p_campaign_id, actor);
  exception
    when raise_exception then
      return jsonb_build_object('status', 'rejected', 'code', sqlerrm);
  end;

  if p_command_id is null or p_expected_token_revision is null then
    return jsonb_build_object('status', 'rejected', 'code', 'INVALID_COMMAND');
  end if;

  select * into scene_row
  from public.scenes s
  where s.id = p_scene_id and s.campaign_id = p_campaign_id
  for update;
  if not found then
    return jsonb_build_object('status', 'rejected', 'code', 'SCENE_NOT_FOUND');
  end if;

  -- Idempotent replay, checked after the scene lock so a concurrent duplicate waits for the original.
  select * into previous
  from public.scene_events e
  where e.actor_user_id = actor and e.command_id = p_command_id;
  if found then
    if previous.campaign_id <> p_campaign_id or previous.payload ->> 'tokenId' <> p_token_id::text then
      return jsonb_build_object('status', 'rejected', 'code', 'INVALID_COMMAND');
    end if;
    return previous.payload || jsonb_build_object('status', 'accepted', 'eventId', previous.id, 'replayed', true);
  end if;

  select * into token_row
  from public.tokens t
  where t.id = p_token_id and t.scene_id = p_scene_id and t.campaign_id = p_campaign_id
  for update;
  if not found then
    return jsonb_build_object('status', 'rejected', 'code', 'TOKEN_NOT_FOUND');
  end if;

  if actor_role <> 'gm' then
    if not token_row.visible_to_players then
      return jsonb_build_object('status', 'rejected', 'code', 'TOKEN_NOT_FOUND');
    end if;
    select c.controller_user_id into controller
    from public.characters c
    where c.id = token_row.character_id;
    if controller is distinct from actor then
      return jsonb_build_object('status', 'rejected', 'code', 'FORBIDDEN');
    end if;
  end if;

  if token_row.revision <> p_expected_token_revision
     or (p_expected_scene_revision is not null and scene_row.revision <> p_expected_scene_revision) then
    return jsonb_build_object(
      'status', 'rejected',
      'code', 'REVISION_CONFLICT',
      'tokenRevision', token_row.revision,
      'sceneRevision', scene_row.revision
    );
  end if;

  if not app_private.footprint_fits(p_x, p_y, token_row.width, token_row.height, scene_row.width, scene_row.height) then
    return jsonb_build_object('status', 'rejected', 'code', 'INVALID_DESTINATION');
  end if;

  update public.tokens
  set x = p_x, y = p_y, revision = revision + 1, updated_at = now()
  where id = token_row.id
  returning revision into new_token_revision;

  update public.scenes
  set revision = revision + 1, updated_at = now()
  where id = scene_row.id
  returning revision into new_scene_revision;

  insert into public.scene_events (
    campaign_id, scene_id, revision, actor_user_id, command_id, event_type, audience, payload
  )
  values (
    p_campaign_id, p_scene_id, new_scene_revision, actor, p_command_id, 'token.moved',
    case when token_row.visible_to_players then 'all' else 'gm' end,
    jsonb_build_object(
      'tokenId', token_row.id,
      'x', p_x,
      'y', p_y,
      'tokenRevision', new_token_revision,
      'sceneRevision', new_scene_revision
    )
  )
  returning id into new_event_id;

  return jsonb_build_object(
    'status', 'accepted',
    'tokenId', token_row.id,
    'x', p_x,
    'y', p_y,
    'tokenRevision', new_token_revision,
    'sceneRevision', new_scene_revision,
    'eventId', new_event_id,
    'replayed', false
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Public command surface (SECURITY INVOKER wrappers)
-- ---------------------------------------------------------------------------

create function public.create_campaign(p_name text, p_ruleset_id text)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select app_private.create_campaign(p_name, p_ruleset_id); $$;

create function public.invite_campaign_member(p_campaign_id uuid, p_user_id uuid)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select app_private.invite_campaign_member(p_campaign_id, p_user_id); $$;

create function public.accept_campaign_invitation(p_campaign_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$ select app_private.accept_campaign_invitation(p_campaign_id); $$;

create function public.suspend_campaign_member(p_campaign_id uuid, p_user_id uuid)
returns void
language sql
security invoker
set search_path = ''
as $$ select app_private.suspend_campaign_member(p_campaign_id, p_user_id); $$;

create function public.create_character(
  p_campaign_id uuid,
  p_name text,
  p_ruleset_id text,
  p_rules_data jsonb default '{}'::jsonb,
  p_controller_user_id uuid default null
)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select app_private.create_character(p_campaign_id, p_name, p_ruleset_id, p_rules_data, p_controller_user_id); $$;

create function public.create_scene(
  p_campaign_id uuid,
  p_name text,
  p_width double precision,
  p_height double precision,
  p_grid_size double precision default 1
)
returns uuid
language sql
security invoker
set search_path = ''
as $$ select app_private.create_scene(p_campaign_id, p_name, p_width, p_height, p_grid_size); $$;

create function public.place_token(
  p_campaign_id uuid,
  p_scene_id uuid,
  p_name text,
  p_x double precision,
  p_y double precision,
  p_width double precision default 1,
  p_height double precision default 1,
  p_character_id uuid default null,
  p_visible_to_players boolean default true
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app_private.place_token(
    p_campaign_id, p_scene_id, p_name, p_x, p_y, p_width, p_height, p_character_id, p_visible_to_players
  );
$$;

create function public.move_token(
  p_command_id uuid,
  p_campaign_id uuid,
  p_scene_id uuid,
  p_token_id uuid,
  p_expected_token_revision bigint,
  p_x double precision,
  p_y double precision,
  p_expected_scene_revision bigint default null
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select app_private.move_token(
    p_command_id, p_campaign_id, p_scene_id, p_token_id,
    p_expected_scene_revision, p_expected_token_revision, p_x, p_y
  );
$$;

-- Player-safe snapshot of a scene in one consistent read. Runs with the caller's rights, so
-- RLS decides which scene and tokens are returned. Returns null when the scene is not visible.
create function public.get_scene_snapshot(p_scene_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'scene', jsonb_build_object(
      'id', s.id,
      'campaignId', s.campaign_id,
      'name', s.name,
      'width', s.width,
      'height', s.height,
      'gridSize', s.grid_size,
      'revision', s.revision
    ),
    'tokens', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id,
        'characterId', t.character_id,
        'actorKind', t.actor_kind,
        'name', t.name,
        'x', t.x,
        'y', t.y,
        'width', t.width,
        'height', t.height,
        'rotation', t.rotation,
        'visibleToPlayers', t.visible_to_players,
        'revision', t.revision
      ) order by t.created_at, t.id)
      from public.tokens t
      where t.scene_id = s.id
    ), '[]'::jsonb)
  )
  from public.scenes s
  where s.id = p_scene_id;
$$;

-- ---------------------------------------------------------------------------
-- Execute grants: authenticated users only.
-- ---------------------------------------------------------------------------

revoke all on function
  app_private.require_user(),
  app_private.require_active_role(uuid, uuid),
  app_private.require_gm(uuid, uuid),
  app_private.footprint_fits(double precision, double precision, double precision, double precision, double precision, double precision),
  app_private.create_campaign(text, text),
  app_private.invite_campaign_member(uuid, uuid),
  app_private.accept_campaign_invitation(uuid),
  app_private.suspend_campaign_member(uuid, uuid),
  app_private.create_character(uuid, text, text, jsonb, uuid),
  app_private.create_scene(uuid, text, double precision, double precision, double precision),
  app_private.place_token(uuid, uuid, text, double precision, double precision, double precision, double precision, uuid, boolean),
  app_private.move_token(uuid, uuid, uuid, uuid, bigint, bigint, double precision, double precision),
  public.create_campaign(text, text),
  public.invite_campaign_member(uuid, uuid),
  public.accept_campaign_invitation(uuid),
  public.suspend_campaign_member(uuid, uuid),
  public.create_character(uuid, text, text, jsonb, uuid),
  public.create_scene(uuid, text, double precision, double precision, double precision),
  public.place_token(uuid, uuid, text, double precision, double precision, double precision, double precision, uuid, boolean),
  public.move_token(uuid, uuid, uuid, uuid, bigint, double precision, double precision, bigint),
  public.get_scene_snapshot(uuid)
from public, anon;

grant execute on function
  app_private.create_campaign(text, text),
  app_private.invite_campaign_member(uuid, uuid),
  app_private.accept_campaign_invitation(uuid),
  app_private.suspend_campaign_member(uuid, uuid),
  app_private.create_character(uuid, text, text, jsonb, uuid),
  app_private.create_scene(uuid, text, double precision, double precision, double precision),
  app_private.place_token(uuid, uuid, text, double precision, double precision, double precision, double precision, uuid, boolean),
  app_private.move_token(uuid, uuid, uuid, uuid, bigint, bigint, double precision, double precision),
  public.create_campaign(text, text),
  public.invite_campaign_member(uuid, uuid),
  public.accept_campaign_invitation(uuid),
  public.suspend_campaign_member(uuid, uuid),
  public.create_character(uuid, text, text, jsonb, uuid),
  public.create_scene(uuid, text, double precision, double precision, double precision),
  public.place_token(uuid, uuid, text, double precision, double precision, double precision, double precision, uuid, boolean),
  public.move_token(uuid, uuid, uuid, uuid, bigint, double precision, double precision, bigint),
  public.get_scene_snapshot(uuid)
to authenticated;
