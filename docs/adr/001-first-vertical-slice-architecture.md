# ADR 001: First deployable vertical-slice architecture

- **Status:** Accepted (2026-12-12). The group chose this stack in the focused delivery plan; the database foundation and the first web screens are built on it.
- **Date:** 2026-12-12
- **Decision owners:** Project maintainers
- **Scope:** First usable independent VTT workflow
- **Related:** [Architecture](../03-architecture.md), [Data Model](../04-data-model.md), [Application Security](../23-application-security.md), [Delivery Readiness Audit](../29-delivery-readiness-audit.md), [Issue #18](https://github.com/fer-duzanjos/vtt-open-ecosystem/issues/18)

## Context

The repository has tested, framework-independent domain packages, including RPG Core, D&D 5e (2014), D&D 5e (2024), and Session Preparation. It does not yet have a deployable campaign application, account and membership model, persistent campaign data, server-enforced authorization, map/token interface, or multiplayer synchronization.

The first independent VTT milestone must prove one complete path:

1. Create a campaign.
2. Create or register a character under one explicit ruleset.
3. Create a scene and attach a map.
4. Place a token linked to the character.
5. Invite and authenticate a player.
6. Allow that player to move only an authorized token.
7. Persist the accepted move and recover the latest state after refresh or reconnect.

The project is free-first, mobile-first, and security-first. The architecture must not require paid hosting, a custom domain, AI services, voice/video, or a permanently running server for local development.

## Decision proposal

Adopt a deliberately small, TypeScript-first application stack for the first vertical slice:

| Layer | Proposal | Reason |
|---|---|---|
| Web client | React + Vite + TypeScript | Browser-first, responsive UI, small setup, static hosting options |
| Domain | Existing pure TypeScript packages | Keep rules and domain invariants independent from UI and vendor SDKs |
| Backend platform | Supabase, initially on the Free plan | Bundles managed PostgreSQL, Auth, private Storage, and Realtime for an early prototype |
| Persistence | PostgreSQL with versioned SQL migrations | Transactions, relational integrity, constraints, and portable data |
| Authorization | PostgreSQL Row Level Security (RLS), explicit grants, and narrowly scoped database functions | Enforce campaign membership and object permissions at the data boundary |
| Realtime | Supabase Realtime Broadcast on private, authorized campaign channels | Deliver accepted state changes without making the WebSocket payload authoritative |
| File storage | Private Supabase Storage bucket for map files | Keep campaign maps private and use storage policies |
| Testing | Node test runner for pure domain; database/RLS integration tests; Playwright for browser flows | Extend existing lightweight test approach and test real authorization boundaries |

This is a proposal for the first slice, not a commitment to use Supabase forever. Keep domain packages vendor-neutral. Isolate Supabase access behind application-level repositories and ports where that improves testability, but do not build a generalized plugin or infrastructure abstraction before a second provider is actually needed.

## Authority and state flow

The database is the source of truth. The browser submits commands; it never broadcasts authoritative game state.

For a token move:

1. The authenticated client submits `campaign_id`, `token_id`, target coordinates, and `expected_revision`.
2. PostgreSQL derives the actor from the authenticated JWT (`auth.uid()`); it ignores any client-supplied user ID or role.
3. The command checks campaign membership, role, token ownership/control, scene membership, coordinate bounds, and the expected revision.
4. One transaction applies the move only if the revision still matches, increments the revision, and records an audit/event row.
5. A database trigger emits a minimal event to the campaign's private Realtime channel only after the accepted database change.
6. Other clients apply the event if its revision is newer. On a revision gap or reconnect, they fetch an authorized snapshot and resume from the current revision.

A stale revision returns a conflict and does not overwrite newer state. Realtime delivery is an optimization for responsiveness, not durable storage or proof of authorization. Clients must be able to recover from missed, duplicated, delayed, or out-of-order messages.

## Security requirements

- Enable RLS on every table exposed through the Data API; define explicit grants and policies for each operation and role.
- Default to deny. A user must be an authenticated campaign member before reading campaign data.
- Resolve GM/player permissions from server-controlled campaign membership records, never user-editable profile metadata or client fields.
- Enforce object-level and property-level permissions. A player can move only a token they control under campaign policy; a player cannot change token ownership, hidden metadata, GM notes, or another player's character.
- Do not send GM-only fields to player clients. A filtered UI is not an authorization boundary.
- Keep map buckets private. Authorize both metadata and object paths against campaign membership; use short-lived signed URLs only after authorization.
- Use private Realtime channels and RLS policies on `realtime.messages`. Disable public channel access for the application.
- Treat client broadcasts as untrusted. The first slice should use database-originated broadcasts for accepted changes; do not accept client messages as canonical token positions.
- Prefer invoker-rights database functions. If a narrowly scoped `SECURITY DEFINER` function is unavoidable, place it in a non-exposed schema, set `search_path = ''`, schema-qualify every object, revoke default execute privileges, and grant only the required role.
- Never expose Supabase secret/service-role keys in browser code, repository files, logs, or client-visible configuration. Use only the publishable key in the browser.
- Add negative tests for non-members, cross-campaign IDs, role escalation, unauthorized token movement, ownership changes, hidden-field leakage, stale revisions, and private-channel subscription attempts.

## Free-plan feasibility and limitations

Supabase's published Free plan currently includes a 500 MB database per project, 1 GB file storage, 5 GB egress, 50,000 monthly active users, 2 million Realtime messages per month, and up to 200 concurrent Realtime connections. The Free plan pauses projects after one week of inactivity, has no automatic database backups, and limits individual uploads to 50 MB. Realtime's published Free limits also include 100 messages per second.

These limits are adequate for local development, a small closed prototype, and validating the vertical slice. They are not a production availability or backup strategy. The project must:
- support local development without a hosted Supabase project;
- document how to export/backup database data and map assets;
- show a clear unavailable/reconnecting state if a free project is paused or the network is unavailable;
- enforce map upload size/type limits in the application and storage bucket;
- avoid promising production uptime or durable backups on the Free plan;
- review actual quotas and pricing again before any public launch or user data migration.

No paid plan, domain, or external AI provider is required for this milestone.

## Alternatives considered

### Self-hosted Node.js API + PostgreSQL + Socket.IO

**Advantages:** full control, conventional server-side authorization, flexible WebSocket lifecycle, straightforward portability.

**Disadvantages:** requires a host that stays available, deployment/operations work, secrets and database administration, and often a paid or sleeping free host. It adds infrastructure before the first user flow is proven.

**Disposition:** Reconsider when a persistent authoritative WebSocket server or custom backend behavior becomes necessary. Keep application contracts portable so migration remains possible.

### Cloudflare Workers + Durable Objects + D1

**Advantages:** edge deployment, request routing, Durable Objects for coordinated room state, and a generous request allowance on the Free Workers plan.

**Disadvantages:** introduces Cloudflare-specific room coordination and storage choices at the same time as the first application workflow; D1/DO data and transaction semantics need a separate prototype and portability assessment.

**Disposition:** Viable alternative for a later realtime-focused architecture spike, not selected for the first persistence/authentication slice.

### Neon PostgreSQL + separate API/auth/realtime providers

**Advantages:** managed PostgreSQL with a Free plan and database portability.

**Disadvantages:** requires separate decisions and integration for authentication, private file storage, authorization, and realtime delivery. Neon scale-to-zero also creates cold-start considerations.

**Disposition:** Keep as a database alternative if Supabase's platform coupling or quota limits become unacceptable.

### Render Free web service + Postgres

**Advantages:** conventional Node.js deployment and familiar server model.

**Disadvantages:** free web services spin down after 15 minutes without inbound traffic, can take about a minute to wake, have ephemeral local filesystems, and free Postgres databases expire after 30 days.

**Disposition:** Suitable for temporary demos, not the preferred home for persistent campaign data.

## Consequences

### Positive

- One provider can supply the minimum auth, relational persistence, private file storage, and realtime pieces.
- PostgreSQL transactions and RLS give a clear place to enforce membership and mutation rules.
- Existing TypeScript domain packages remain independent and reusable.
- Local-first development and a no-paid-service prototype remain possible.
- The system can begin with request/response commands and add richer realtime behavior only where needed.

### Negative and risks

- Supabase introduces platform coupling in Auth, Storage, and Realtime even though PostgreSQL itself is portable.
- Free projects pause after inactivity and do not include automatic backups.
- RLS policies and database functions require careful tests; misconfiguration can expose campaign data.
- Realtime quotas and private-channel authorization add operational constraints.
- A single-provider Free plan is suitable for a prototype, not a production reliability guarantee.

## Implementation sequence

1. Add a minimal React/Vite application shell and local environment instructions.
2. Add Supabase local development configuration and SQL migration workflow; hosted credentials remain optional for local tests.
3. Define users, campaigns, memberships, characters, scenes, maps, tokens, and revision/event records. Use stable IDs and explicit ruleset IDs/version metadata.
4. Add RLS, grants, and authorization tests before connecting UI reads or writes.
5. Implement campaign creation and GM membership.
6. Implement character registration with ruleset separation; do not build the full character creator yet.
7. Implement scene creation and private map upload with strict limits.
8. Implement token placement and a single authoritative move command with revision checking.
9. Add private database-originated Broadcast and reconnect snapshot recovery.
10. Add Playwright coverage for GM and player flows on desktop and a mobile viewport.

Every step must include a working vertical increment, automated tests, and a documented limitation. Do not add voice/video, dynamic lighting, fog of war, AI generation, external integrations, or complex deployment infrastructure to this first slice.

## Review triggers

Revisit this ADR when:
- the app needs a continuously running authoritative server;
- realtime fan-out or latency exceeds the Free plan's useful limits;
- production backups, uptime guarantees, or a public launch are required;
- provider-specific behavior blocks local development or portability;
- the project needs multi-region state or a more advanced collaboration model.

## Sources reviewed (2026-12-12)

- Supabase Free plan and pricing: https://supabase.com/pricing
- Supabase Realtime limits: https://supabase.com/docs/guides/realtime/limits
- Supabase Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase API security: https://supabase.com/docs/guides/api/securing-your-api
- Supabase Realtime Broadcast: https://supabase.com/docs/guides/realtime/broadcast
- Supabase Realtime authorization: https://supabase.com/docs/guides/realtime/authorization
- Supabase Storage upload limits: https://supabase.com/docs/guides/storage/uploads/file-limits
- Supabase Edge Function limits: https://supabase.com/docs/guides/functions/limits
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Neon Free plan quotas: https://neon.com/docs/introduction/pro-plan
- Render Free services: https://render.com/docs/free
