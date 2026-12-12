# First Vertical Slice: Database Foundation

**Status:** Implemented and tested against plain PostgreSQL 16/17 with a Supabase compatibility shim. Not yet run on a hosted Supabase project or through the Supabase local stack.
**Related:** ADR 001 — first vertical-slice architecture (PR #19), First-slice data and persistence contract (PR #20), [Application security baseline](23-application-security.md), [Delivery readiness audit](29-delivery-readiness-audit.md)
**Code:** [`supabase/`](../supabase/README.md)

## What this increment delivers

This is steps 2–8 of the contract's implementation sequence, limited to the database. It contains no web client, map upload or realtime broadcast yet.

| Capability | Where |
|---|---|
| Profiles created with each auth user | `app_private.handle_new_user` trigger |
| Campaign creation with an atomic GM membership | `create_campaign` |
| GM invitations by user id, acceptance, suspension | `invite_campaign_member`, `accept_campaign_invitation`, `suspend_campaign_member` |
| Campaign-scoped characters with one controller and the campaign's ruleset | `create_character` |
| Scenes with bounded dimensions and a revision counter | `create_scene` |
| Token placement, visible or hidden from players | `place_token` |
| Authoritative, idempotent token movement with revision checks | `move_token` |
| Player-safe scene snapshot for reconnects | `get_scene_snapshot` |
| Append-only scene events, one per scene revision | `scene_events` table |

## Security model

- **Read through RLS, write through commands.** Clients have `select` on the tables and nothing else (except renaming their own profile). Every write is a function call, so no client can set a role, owner, controller, ruleset, campaign id or revision directly.
- **Identity from the session.** Commands read the actor from `auth.uid()` and the role from the persisted membership. No command accepts a user id for the caller.
- **No anonymous access.** `anon` has no table grants and no `execute` on any command.
- **Definer functions are fenced.** Every `security definer` function lives in `app_private`, which is not exposed through the Data API, and sets `search_path = ''`. The public functions are `security invoker` wrappers.
- **Hidden state stays on the server.** Hidden tokens and the events about them are filtered by RLS. A player who targets a hidden token gets `TOKEN_NOT_FOUND`, the same answer as for a token that does not exist.
- **No enumeration by id.** Ids from another campaign return `NOT_A_MEMBER`, `SCENE_NOT_FOUND` or `TOKEN_NOT_FOUND`, never a different error that would confirm the row exists.

## Token movement

`move_token(command_id, campaign_id, scene_id, token_id, expected_token_revision, x, y, expected_scene_revision?)` returns a typed result instead of raising:

```json
{ "status": "accepted", "tokenId": "…", "x": 5, "y": 6, "tokenRevision": 1, "sceneRevision": 2, "eventId": "…", "replayed": false }
{ "status": "rejected", "code": "REVISION_CONFLICT", "tokenRevision": 1, "sceneRevision": 2 }
```

Rejection codes: `NOT_AUTHENTICATED`, `NOT_A_MEMBER`, `CAMPAIGN_ARCHIVED`, `INVALID_COMMAND`, `SCENE_NOT_FOUND`, `TOKEN_NOT_FOUND`, `FORBIDDEN`, `REVISION_CONFLICT`, `INVALID_DESTINATION`.

The function locks the scene row and then the token row, so concurrent moves serialize and only one can commit from a given expected revision. The token update, the scene revision increment and the `token.moved` event are written in one transaction. A retry with the same command id returns the original result with `replayed: true` and writes nothing.

The other commands raise an exception whose message is a stable code, for example `FORBIDDEN`, `RULESET_MISMATCH` or `INVALID_SCENE`.

## Decisions taken for the contract's open questions

These are the narrowest safe choices from section 10 of the data contract. Changing any of them needs a new migration and updated tests.

| Open question | Decision in this slice |
|---|---|
| Can a GM also act as a player? | No. A user has one membership per campaign. GMs can move every token anyway. |
| How do invitations work? | The GM invites an existing user by user id. There is no email lookup, so the command cannot be used to discover accounts. Invitation links are a later increment. |
| Can a character have several controllers? | No. One controller, who must be a member of the same campaign. Players always control the characters they create. |
| Is movement freeform or grid-constrained? | Freeform inside the scene. The whole token footprint must fit inside the scene bounds. |
| Coordinate convention | Scene units, origin at the top-left corner. `grid_size` records the grid cell size in the same units. |
| Scene and token revisions | Separate. The token revision is always checked. The scene revision is checked only when the client sends `expected_scene_revision`, so players moving different tokens do not block each other. |
| Can characters mix rulesets? | No. A character must use its campaign's ruleset (`dnd5e-2014` or `dnd5e-2024`). |
| Deletion and retention | No delete commands yet. Campaigns have an `archived` status; archived campaigns stay readable and reject commands. |

## Tests

`supabase/tests/` holds 29 tests that apply every migration to a fresh database:

- **Authorization:** anonymous access, outsiders with known ids, direct table writes with forged identities and revisions, player attempts at GM commands, invited-but-not-joined users, suspension, ruleset mixing, character control, cross-campaign references and profile privacy.
- **Movement:** accepted moves recorded exactly once, control rules, stale revisions without partial writes, optional scene revision, idempotent retries, footprint bounds including NaN and infinities, two concurrent transactions from the same revision, rollback, hidden-token privacy, and snapshot plus missed-event recovery.

The tests were also checked against deliberately broken migrations: removing the hidden-token RLS condition, or leaving the default grants to `anon` in place, makes the matching tests fail.

## Known limitations and next increments

1. **Supabase stack not yet exercised.** The tests use a shim for `auth.uid()`, the `auth.users` table and the API roles. The migrations still need a run through `supabase db reset` and the Data API (PostgREST) with real JWTs.
2. **No realtime yet.** Accepted events are stored, but no private Broadcast is sent. Next step: a database-originated broadcast on a private per-scene channel, with RLS on `realtime.messages`.
3. **No maps yet.** `assets` and `scene_maps` from the contract, the private Storage bucket and upload limits are the next schema increment.
4. **No web client.** The React/Vite shell, sign-in and the GM and player screens come after the realtime and map increments, with Playwright tests on desktop and mobile viewports.
5. **Limited membership management.** There is no reactivation, role change, ownership transfer or invitation expiry yet.
6. **Hidden token moves advance the scene revision for everyone.** A player's client sees a revision gap and refetches the snapshot. That is correct, but it reveals that something changed, not what.
