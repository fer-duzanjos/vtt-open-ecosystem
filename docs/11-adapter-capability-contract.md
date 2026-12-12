# Adapter Capability Contract

## Status
Proposed technical contract. This document defines the boundary every platform adapter must implement. It does not assert that any platform supports every capability.

## Purpose
An adapter translates between one external VTT's documented integration surface and the ecosystem's stable application contracts. It is an infrastructure boundary, not a rules engine.

The adapter must never:
- Reimplement D&D rules or character calculations.
- Assume that a platform exposes a remote API because it has a client-side SDK.
- Read or write data outside the connected user's authorized scope.
- silently discard unsupported or unknown fields.
- Claim a capability that has not been documented and tested for the declared platform version.

## Design principles
1. Capability-driven: expose only operations the platform actually supports.
2. Least privilege: request the minimum permissions for the selected workflow.
3. Explicit synchronization: every operation declares direction and authority.
4. Portable domain: external identifiers and schemas do not leak into core domain models.
5. Observable failures: return structured errors and actionable diagnostics.
6. Version-aware: record platform and adapter compatibility.
7. Optional integration: disabling an adapter must not affect the RPG Core Engine or independent VTT.

## Adapter identity and lifecycle

```ts
type AdapterId = string;
type SemVer = string;

interface AdapterDescriptor {
  id: AdapterId;
  displayName: string;
  adapterVersion: SemVer;
  supportedPlatformVersions: string[];
  integrationKind:
    | "official-sdk"
    | "public-client-api"
    | "documented-extension"
    | "authorized-script"
    | "file-exchange";
}

interface AdapterContext {
  actorId: string;
  authorization: "not-required" | "granted" | "limited" | "expired" | "denied";
  platformVersion?: string;
}
```

Adapters must support an explicit initialize/check/disconnect lifecycle. Disconnecting revokes local tokens or credentials held by the adapter and stops synchronization. It must not delete remote campaign data.

## Capability model

Capabilities are discovered at runtime where possible and are always constrained by documented support, current permissions, and a tested platform version.

```ts
type DataOperation = "read" | "create" | "update" | "delete";

type DataResource =
  | "character"
  | "campaign"
  | "session"
  | "scene"
  | "token"
  | "combat"
  | "chat"
  | "metadata"
  | "asset";

interface ResourceCapability {
  resource: DataResource;
  operations: DataOperation[];
  scope: "current-user" | "current-room" | "current-scene" | "campaign" | "global";
  requiresUserAction: boolean;
  permissionDescription?: string;
}

interface AdapterCapabilities {
  resources: ResourceCapability[];
  synchronization: {
    pull: boolean;
    push: boolean;
    bidirectional: boolean;
    realtimeEvents: boolean;
  };
  constraints: {
    maxPayloadBytes?: number;
    rateLimitDescription?: string;
    supportedFormats: string[];
  };
}
```

Do not use a single broad boolean such as `characterWrite` if create, update, and delete permissions differ. Report each operation and scope separately.

## Normalized operation results

```ts
type AdapterErrorCode =
  | "NOT_CONNECTED"
  | "AUTHORIZATION_REQUIRED"
  | "PERMISSION_DENIED"
  | "UNSUPPORTED_OPERATION"
  | "UNSUPPORTED_RESOURCE"
  | "VALIDATION_FAILED"
  | "RATE_LIMITED"
  | "PAYLOAD_TOO_LARGE"
  | "REMOTE_NOT_FOUND"
  | "CONFLICT"
  | "PLATFORM_UNAVAILABLE"
  | "VERSION_UNSUPPORTED"
  | "UNKNOWN";

interface AdapterError {
  code: AdapterErrorCode;
  message: string;
  retryable: boolean;
  details?: Record<string, unknown>;
}

type AdapterResult<T> =
  | { ok: true; value: T; warnings: string[] }
  | { ok: false; error: AdapterError };
```

Errors must not expose secrets, access tokens, private endpoint details, or unnecessary personal data.

## Data mapping and provenance
- Map external records into versioned internal DTOs before passing them to domain services.
- Keep the external platform ID, resource ID, and source schema version in adapter-owned mapping metadata.
- Preserve unknown source fields only when safe, permitted, and useful; isolate them from trusted domain fields.
- Record provenance for imported content: source platform, source identifier, import time, adapter version, and mapping version.
- Validate types, ranges, required fields, and ownership before accepting imported data.
- Never treat imported values as trusted rules calculations. Recalculate derived values in the RPG Core Engine.

## Synchronization contract
Every synchronization job must declare:
- Direction: pull, push, or explicitly approved bidirectional.
- Resource types and identifiers in scope.
- Initiating user and permission context.
- Source of truth for each field.
- Conflict policy.
- Last successful cursor or checkpoint, if the platform documents one.
- Result summary and audit event.

Initial conflict policy: **no silent last-write-wins**. If both sides changed the same field and no authoritative source is configured, return a conflict for user resolution. Avoid automatic deletion propagation in the first release.

The ecosystem's own database is authoritative for its native campaign and character records. An external platform remains authoritative for platform-owned state such as its own scene rendering and native token placement unless an explicit, user-approved mapping says otherwise.

## Security and privacy
- Use platform-supported authentication and permission prompts.
- Store credentials only in an appropriate secure backend or platform-approved storage; never commit credentials.
- Do not put server secrets in browser bundles or extension manifests.
- Minimize transferred data and avoid sending full character sheets when a small status or identifier is sufficient.
- Respect platform role, room, scene, and document permissions at operation time, not only at connection time.
- Treat extension metadata and imported payloads as untrusted input.
- Provide disconnect and revoke behavior.
- Log operation type, resource reference, outcome, and timestamp; avoid logging full private payloads by default.

## Initial minimal interface

```ts
interface VttAdapter {
  describe(): AdapterDescriptor;
  initialize(context: AdapterContext): Promise<AdapterResult<void>>;
  getCapabilities(): Promise<AdapterResult<AdapterCapabilities>>;
  checkConnection(): Promise<AdapterResult<{ connected: boolean }>>;
  disconnect(): Promise<AdapterResult<void>>;
}
```

Resource-specific methods should be added only when a concrete platform workflow is selected. Avoid speculative methods for every possible resource.

## First proof of concept: read-only extension
The first prototype should validate the extension lifecycle without writing character or campaign data.

Minimum behavior:
1. Load through the platform's documented extension mechanism.
2. Initialize the official SDK.
3. Detect whether a room and scene are ready, if those APIs are available.
4. Display a read-only status panel.
5. Display current role/permission state only where the official SDK exposes it.
6. Handle missing scene, denied permission, SDK failure, and unsupported version.
7. Disconnect cleanly.

No account linking, external backend, character import, campaign write, or bidirectional sync is required for this first slice.

## Conformance test checklist
- [ ] Descriptor has a stable adapter ID and version.
- [ ] Declared platform version is recorded.
- [ ] Every capability is backed by official documentation and a test.
- [ ] Unsupported operations return `UNSUPPORTED_OPERATION`.
- [ ] Permission denial returns `PERMISSION_DENIED` without retry loops.
- [ ] Disconnection stops listeners and synchronization.
- [ ] Malformed external data is rejected with validation details.
- [ ] Conflicts are surfaced rather than silently overwritten.
- [ ] No secrets or full private payloads appear in logs.
- [ ] Disabling the adapter leaves the RPG Core Engine operational.

## Open decisions
- Whether adapters run only inside the platform, in the companion frontend, or through a backend bridge; decide per platform and permission model.
- Whether a common event envelope is needed after the first two adapters exist.
- Whether any platform supports durable cursors or reliable change events suitable for synchronization.
- Which internal DTO versioning policy to adopt before the first persistent import/export feature.

## Evidence and review
This is an internal architecture proposal. Platform-specific capability claims must be linked to official documentation in `docs/02-platform-analysis.md` and verified against the actual supported platform version before implementation.
