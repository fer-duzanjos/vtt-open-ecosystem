# First Vertical Slice: Data and Persistence Contract

**Status:** Proposed implementation contract  
**Related:** [ADR 001 — First vertical-slice architecture](adr/001-first-vertical-slice-architecture.md), [Initial data model](04-data-model.md), [Application security baseline](23-application-security.md), [Character-to-token synchronization](17-character-token-synchronization.md), [Live session runtime](35-live-session-runtime.md)  
**Scope:** The first independently deployable campaign-to-token-movement workflow. This document refines existing domain requirements; it does not claim that a database, API, or multiplayer workflow has been implemented.

## 1. Goals and non-goals

The first persisted workflow must support:

1. An authenticated user creates a campaign and becomes its GM.
2. The GM adds a player as a campaign member.
3. A campaign member creates or joins a character in that campaign.
4. The GM creates a scene, uploads a map asset, and places a token.
5. An authorized player moves a token.
6. The server validates and commits the move atomically, increments the scene revision, and publishes an authorized update.
7. A reconnecting client fetches a fresh authorized snapshot and resumes from the canonical revision.

Non-goals for this slice: full character-sheet rules automation, combat, chat, dice, fog of war, lighting, AI, public asset sharing, offline write queues, cross-campaign character reuse, and a complete map editor. These remain separate milestones.

## 2. Design invariants

- PostgreSQL is the canonical source of truth. Realtime messages are notifications, never authoritative state.
- Every campaign-owned row has an explicit `campaign_id`; child relationships must prove that their parents belong to the same campaign.
- The authenticated identity is derived from the database session (for Supabase, `auth.uid()`), never from a client-supplied user ID.
- Campaign role and membership status are read from persisted membership, never trusted from request payloads or frontend state.
- Authorization is enforced in the database/API boundary for every read, write, subscription, and storage operation.
- GM-only fields are stored separately from player-readable records. A UI filter is not a security boundary.
- Ruleset identity is explicit and immutable for a character's rules-dependent data. Initial identifiers are `dnd5e-2014` and `dnd5e-2024`.
- Every mutable scene state has a monotonically increasing revision. Stale writes fail rather than silently overwriting newer state.
- Events are append-only audit/history records. They do not replace normalized current-state rows.
- IDs are opaque UUIDs; display names are mutable and are never authorization keys.

## 3. Minimum relational model

The following is the logical contract, not final SQL. Use UUID primary keys, `timestamptz` creation/update timestamps, foreign keys, check constraints, and indexes on all foreign-key and authorization lookup columns.

| Table | Essential fields | Notes |
|---|---|---|
| `profiles` | `user_id` (PK, references auth user), `display_name`, timestamps | Public profile only; never store credentials here. |
| `campaigns` | `id`, `owner_user_id`, `name`, `status`, `default_ruleset_id`, timestamps | Owner is the initial GM; ownership transfer is a separate privileged workflow. |
| `campaign_memberships` | `id`, `campaign_id`, `user_id`, `role`, `status`, `joined_at` | Unique `(campaign_id, user_id)`; roles initially `gm` and `player`; status `invited`, `active`, `suspended`. |
| `characters` | `id`, `campaign_id`, `created_by`, nullable `controller_user_id`, `name`, `ruleset_id`, `rules_data`, timestamps | First slice supports campaign-scoped characters only. Validate `rules_data` against a versioned ruleset schema in domain code and server boundary. |
| `scenes` | `id`, `campaign_id`, `name`, `width`, `height`, `grid_config`, `revision`, timestamps | Dimensions and grid configuration are validated, bounded values. Revision starts at 0 or 1 consistently. |
| `assets` | `id`, `campaign_id`, `uploaded_by`, `storage_key`, `media_type`, `byte_size`, `checksum`, `status`, timestamps | Private storage only; status begins as pending and becomes ready only after validation. |
| `scene_maps` | `id`, `campaign_id`, `scene_id`, `asset_id`, `transform` | Explicit relation between a scene and a validated map asset. Enforce same-campaign references. |
| `tokens` | `id`, `campaign_id`, `scene_id`, nullable `character_id`, `actor_kind`, `x`, `y`, `width`, `height`, `rotation`, `display_config`, `revision`, timestamps | Position is in scene grid/world coordinates under a documented coordinate convention. `actor_kind` distinguishes linked character and independent actor. |
| `scene_events` | `id`, `campaign_id`, `scene_id`, `revision`, `actor_user_id`, `event_type`, `payload`, `created_at` | Append-only accepted state transitions. Unique `(scene_id, revision)`; payloads contain only fields safe for the event's audience. |

### 3.1 Required constraints

- A membership is unique per campaign and user.
- A campaign's owner must have an active GM membership. Creation must establish both atomically.
- `characters.ruleset_id` must be an allowlisted stable identifier; it must not be inferred from a sheet's display name.
- A linked token's character must belong to the same campaign. An independent token has no linked character and owns its own actor state in a later extension.
- Scene, map, token, and asset references must be campaign-consistent. Use composite foreign keys where practical (for example, unique `(id, campaign_id)` on parent tables and matching composite references).
- Scene dimensions, token coordinates, token dimensions, rotation, asset size, and JSON payload sizes have explicit server-side bounds.
- Token placement and movement must reject coordinates outside the scene bounds, including the token footprint.
- Deleting a campaign must not cascade immediately through uploaded objects without a defined retention/cleanup process. Prefer soft deletion/archive followed by a controlled purge workflow.
- No public bucket or anonymous read policy is allowed for campaign maps in this slice.

### 3.2 Private data separation

Do not put GM-only notes, hidden encounter information, unrevealed clues, private player notes, or secret asset metadata into rows returned to ordinary campaign members.

When those features are introduced, store them in separate tables such as `campaign_gm_notes`, `scene_gm_notes`, or `character_private_data`, each with explicit GM/controller authorization. Player-safe projections should be assembled from player-readable records only. Never send a complete row and rely on the client to hide fields.

## 4. Roles and authorization matrix

All rows below assume an authenticated user. Anonymous users have no campaign access. A user who is not an active member has no access even if they know a UUID.

| Operation | GM | Player | Non-member / anonymous |
|---|---|---|---|
| Read campaign metadata | Yes | Limited player-safe fields | No |
| Read active member list | Yes | Minimal roster needed by play | No |
| Invite, suspend, change role | Yes | No | No |
| Create/edit/archive scene | Yes | No | No |
| Upload/attach/remove map asset | Yes | No | No |
| Place, resize, configure, delete token | Yes | No | No |
| Read player-safe scene snapshot | Yes | Yes | No |
| Move a token | Yes | Only if controller or explicitly granted control | No |
| Read GM-only notes | Yes | No | No |
| Change ruleset or campaign owner | Explicit privileged flow | No | No |

Additional requirements:

- A player may read only the character fields authorized for that player and campaign. Character ownership/controller checks are distinct from campaign membership.
- A player cannot change `campaign_id`, `controller_user_id`, `ruleset_id`, ownership, role, hidden visibility, or server-maintained revisions through mass assignment.
- Membership suspension immediately revokes data reads, writes, storage access, and realtime subscriptions.
- Service-role credentials are server-only and must never be included in a browser bundle or client configuration.
- Storage object keys are not authorization. Every download/upload operation must verify active membership and the asset's campaign.
- Realtime channels must be private and scoped to one campaign/scene; subscription authorization must be checked against current membership.

## 5. Token movement command contract

The client submits an intent, not a database patch:

```ts
type MoveTokenCommand = {
  commandId: string;       // UUID generated once; reused for retries
  campaignId: string;
  sceneId: string;
  tokenId: string;
  expectedSceneRevision: number;
  expectedTokenRevision: number;
  destination: { x: number; y: number };
};
```

The client must not send authoritative fields such as `actor_user_id`, `role`, `controller_user_id`, `campaign_owner_id`, or the resulting revision. The server derives the actor identity from the authenticated session and resolves permissions from current database rows.

### 5.1 Atomic server procedure

A database function or trusted server command performs the following in one transaction:

1. Resolve the authenticated user; reject missing identity.
2. Lock or otherwise serialize the target scene/token state for the update.
3. Verify active membership in the command's campaign.
4. Verify that the scene and token both belong to that campaign and that the token belongs to that scene.
5. Resolve GM/player role from membership. For a player, verify token control using the canonical character controller or an explicit token-control grant.
6. Verify the supplied expected scene and token revisions. On mismatch, return a typed conflict and do not mutate anything.
7. Validate finite coordinates, scene bounds, token footprint, and allowed movement constraints.
8. Update token position and token revision; increment scene revision exactly once.
9. Insert one accepted `token.moved` event with the new revisions and safe payload.
10. Commit. Only after commit may a private realtime notification be broadcast.

The exact locking strategy and SQL implementation must be reviewed for transaction isolation and race behavior. A check followed by an unprotected update is not sufficient.

### 5.2 Idempotency and errors

- `commandId` is unique per actor and campaign (or globally unique) and is recorded with the accepted command. A retry with the same ID returns the original result and must not move the token twice.
- A conflict returns a stable error code such as `REVISION_CONFLICT` plus the current revision, without leaking inaccessible row data.
- Other stable codes include `NOT_AUTHENTICATED`, `NOT_A_MEMBER`, `FORBIDDEN`, `TOKEN_NOT_FOUND`, `INVALID_DESTINATION`, and `SCENE_NOT_FOUND`.
- Do not distinguish inaccessible identifiers in a way that enables cross-campaign enumeration.
- Client optimistic movement may be shown as provisional, but must revert or reconcile on rejection. It is never treated as committed state.

## 6. Event and reconnect contract

A committed event contains at minimum: event ID, campaign ID, scene ID, resulting scene revision, event type, safe payload, actor ID (visible only where policy permits), and server timestamp.

For `token.moved`, the player-safe payload may contain token ID, destination, token revision, and scene revision. It must not contain GM notes, hidden tokens, private character fields, storage credentials, or unrelated campaign data.

Reconnect sequence:

1. Authenticate and re-check active membership.
2. Subscribe to the private scene channel.
3. Fetch a player-safe snapshot and its canonical scene revision.
4. Apply only notifications newer than the snapshot revision; discard duplicates and older messages.
5. If a revision gap is detected, fetch a fresh snapshot instead of guessing missing state.
6. If the user's membership is revoked, stop subscriptions and clear campaign data from client memory.

A notification arriving before the snapshot is handled by revision comparison. The client must not trust a broadcast as proof of authorization or as a replacement for a canonical snapshot.

## 7. Row-level security and storage policy shape

Enable RLS on every table reachable through a client-facing API. The default policy is no access.

- `profiles`: a user may update only their own profile; other profile reads are limited to fields needed by active co-members.
- `campaigns`: active members may read safe metadata; only GM membership may update.
- `campaign_memberships`: members may read the minimum roster; only GM may invite/change roles/suspend; users may not self-promote or reactivate themselves.
- `characters`: active members may read player-safe fields; writes require the character controller or GM, with column/property-level restrictions enforced by a trusted function or separated tables.
- `scenes`, `scene_maps`, `tokens`: active members may read player-visible records; only GM may create/configure/delete. Token movement is not a generic row update and must go through the atomic command.
- `assets`: access requires active membership and matching campaign ownership; upload finalization and deletion are server-validated.
- `scene_events`: read only events allowed for the current audience; insert only through trusted state-transition functions; no update/delete from clients.

Do not rely on RLS policies that recursively query the same protected table in a way that causes recursion or ambiguous authorization. If a narrowly scoped helper function is required, keep it in a non-exposed schema, use a fixed empty `search_path`, schema-qualify all object references, revoke default execution grants, and grant execution only to the required roles. Prefer ordinary security-invoker behavior; any security-definer function requires explicit review and tests.

Realtime must use private channels and the provider's authorization mechanism. A database table policy alone is not proof that channel broadcasts are protected. Never broadcast a campaign-wide payload containing hidden state to every member.

## 8. Migration and implementation sequence

1. Start the local database/auth/storage stack and commit only non-secret example configuration.
2. Add versioned migrations for profiles, campaigns, memberships, and constraints.
3. Add RLS policies and negative authorization tests before exposing any campaign API.
4. Add scenes, assets, scene-map relations, and private storage rules.
5. Add characters with explicit ruleset IDs and validated schema version.
6. Add tokens, scene revisions, command idempotency, and append-only events.
7. Implement the atomic movement command and private notification.
8. Implement snapshot/reconnect behavior.
9. Add browser-level tests for GM and player flows on desktop and mobile breakpoints.

Each migration must be reversible where practical, reviewed independently, and tested against a clean local database. Never edit an already-applied migration to change deployed schema; add a new migration.

## 9. Required automated tests

### Access-control tests

- Anonymous user cannot read or mutate any campaign-owned table.
- User A cannot read, update, delete, subscribe to, or download assets from User B's campaign.
- A player cannot invite users, change roles, promote themselves, or edit GM-only fields.
- A suspended member loses access immediately.
- A player cannot move a token controlled by another player.
- A player cannot forge another actor ID, role, controller, campaign ID, or revision.
- Cross-campaign foreign-key combinations are rejected.

### State and concurrency tests

- Valid GM movement succeeds and increments token/scene revisions exactly once.
- Valid player movement succeeds only for a controlled token.
- Stale expected revisions fail without partial writes.
- Two concurrent moves cannot both commit from the same expected revision.
- Replaying the same command ID does not create a second move/event.
- Out-of-bounds, non-finite, negative-size, oversized, and malformed coordinate inputs fail.
- A failed event insert rolls back the token update and revision increment.
- A client cannot write directly to token position or scene revision.

### Privacy and reconnect tests

- Player snapshots and events omit GM-only records and hidden state.
- A notification cannot expose an unauthorized token or character field.
- Duplicate and out-of-order events do not regress client state.
- A revision gap triggers a fresh snapshot.
- Membership revocation prevents further channel delivery and clears cached campaign data.

## 10. Open decisions before schema implementation

These decisions must be recorded before or during the first migration, not guessed in client code:

- Whether a GM may also act as a player in the same campaign.
- Whether campaign invitations are email-based, link-based, or both, and their expiration/revocation rules.
- Whether a character can be controlled by more than one user.
- Whether player token movement is freeform or constrained by grid/rules in the first slice.
- The canonical coordinate convention (pixels, grid units, or normalized scene units) and grid origin.
- Whether scene and token revisions share one aggregate revision or use separate revisions with a documented ordering rule.
- Retention, export, account deletion, and campaign deletion semantics.

Until these are decided, use the narrowest safe behavior: one controller per character, GM-controlled invitations, bounded scene coordinates, no offline writes, and explicit revision conflict responses.

## 11. Completion criteria

This contract is ready to guide implementation when the team has reviewed the open decisions, approved the exact migration shape, and added tests proving the security and concurrency invariants above. It is not itself evidence that the first vertical slice is implemented, deployed, or secure.
