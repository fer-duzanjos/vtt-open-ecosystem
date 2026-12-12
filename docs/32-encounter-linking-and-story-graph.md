# Session Preparation Domain Contracts

**Status:** Proposed domain contract; no user-facing workflow or persistence is implemented.  
**Depends on:** [Session Preparation Studio](30-session-preparation-studio-and-campaign-calendar.md), campaign/world model, application security baseline.

## 1. Boundary

Session preparation is an application-domain capability, not part of a D&D rules package. It must not import D&D 2014 or D&D 2024 implementation details. Ruleset-specific validation is delegated through an explicit ruleset capability boundary when a later workflow needs it.

The first implementation should be a pure TypeScript domain package with no database, browser, AI provider, file parser, or VTT SDK dependency. Persistence, authorization, document parsing, AI extraction and UI orchestration belong in application/infrastructure layers.

## 2. Core records

### SessionPreparation

Represents one preparation workspace belonging to a campaign or an unassigned draft.

Required identity: `id`, `createdBy`, `title`, `status`, `sourceIds`. Optional: `campaignId`, `sessionId`, `summary`, `expectedDurationMinutes`, `locale`.

Statuses: `draft`, `in-review`, `ready`, `archived`.

### PreparationSource

Represents one original input file or pasted note. Required: `id`, `preparationId`, `createdBy`, `kind` (`document` or `pasted-notes`), `displayName`, `contentFingerprint`, `status`.

Source status: `active`, `superseded`, `archived`. A source reference is metadata only; raw file bytes and extracted text are handled by private storage/parser services. Never place raw source content in public logs or analytics.

### PreparationSourcePassage

A stable reference to a source passage: `id`, `sourceId`, `locator`, optional `quote` or `excerpt`. Locator may be page/paragraph, heading/paragraph, text offset, or another parser-specific coordinate. Locators must identify the original source version and must not be assumed portable after a file changes.

### PreparationNode

An editable unit in the preparation outline. Node types: `act`, `scene`, `beat`, `npc`, `location`, `creature`, `faction`, `clue`, `test`, `dialogue`, `read-aloud`, `gm-note`, `player-prompt`, `object`, `reward`, `encounter`, `handout`, `other`.

Required: `id`, `preparationId`, `type`, `title`, `createdBy`, `visibility`, `reviewStatus`. Optional: `parentId`, `body`, `sortOrder`, `sourcePassageIds`, `sourceClassification`, `metadata`.

Source classification: `source-explicit`, `source-normalized`, `inferred`, `gm-authored`. Review status: `suggested`, `accepted`, `rejected`, `edited`.

Visibility: `gm-only`, `player-facing`, `reveal-controlled`, `character-specific`. Character-specific nodes require explicit character IDs. Visibility is an authorization input, not just a display hint.

The outline hierarchy must preserve acts, scenes and beats; not every node must be a child of a scene. The GM may change parent/order without changing source attribution.

### PreparationEdge

Represents an explicit relationship between nodes: `precedes`, `alternative-to`, `reveals`, `requires`, `triggered-by`, `consequence-of`, `located-at`, `involves`, `supports-clue`, `custom`.

Edges are directional where their meaning requires direction. Do not infer a required prerequisite merely because two items appear in sequence in a document.

### EncounterPlan

An encounter is a structured node with optional phase records. A phase can contain entry/exit conditions, combatant references, environment events, objectives and GM notes. Initiative-count events store an explicit initiative count and effect description. These records describe encounter design; they do not replace ruleset validation or the live combat engine.

### AssetSuggestion

Required: `id`, `preparationId`, `purpose`, `title`, `createdBy`, `status`, `visibility`. Optional: `nodeIds`, `sourcePassageIds`, `brief`, `constraints`, `existingAssetId`.

Purposes: `scene-illustration`, `npc-portrait`, `creature-portrait`, `location-art`, `tactical-map`, `handout`, `token`, `ambience`, `other`.

Statuses: `suggested`, `approved`, `skipped`, `in-progress`, `ready`, `rejected`.

An approved suggestion is not itself a published asset. A separate asset record and explicit reveal/publish action are required.

## 3. Invariants

1. Every record belongs to exactly one preparation workspace; referenced source passages belong to a source in that workspace.
2. IDs are unique within the relevant collection and all references resolve.
3. Parent-child relationships cannot cross workspaces or contain cycles.
4. Edges cannot connect nodes from different workspaces.
5. A node marked as a source extraction must reference at least one source passage. A GM-authored node may have no source passage.
6. Inferred material must never be labeled as source-explicit.
7. Rejected suggestions are retained as review history or an auditable decision, not silently reintroduced as accepted canon.
8. A superseded source remains available for provenance; it must not silently replace current source references.
9. Character-specific visibility requires one or more character IDs.
10. Player-facing projections are generated only after server-side authorization. Client filtering is insufficient.
11. Asset generation, upload, approval and reveal are separate state transitions.
12. An asset or node cannot become player-visible solely because an AI provider returned a result.
13. Source changes invalidate or mark affected passage locators as stale; they do not silently remap a citation to unrelated text.
14. Unknown parser metadata is preserved as opaque metadata or omitted; it must not be guessed.

## 4. Extraction contract

An extraction provider returns proposals, not authoritative records. Each proposal includes:
- proposed node type and title;
- optional body and structured metadata;
- source passage references;
- source classification;
- confidence or uncertainty notes where available;
- unresolved ambiguity/contradiction flags.

The application validates all identifiers and references, scopes them to the preparation, and assigns review status `suggested`. The GM explicitly accepts, edits or rejects each proposal. Provider output is untrusted input; it cannot select permissions, reveal content, alter campaign membership or invoke tools.

Extraction must support a no-AI path: the GM can manually create sources, nodes, edges, encounters and asset suggestions.

## 5. Multi-source reconciliation

When sources disagree:
- preserve both source passages;
- record the conflict and affected nodes;
- allow the GM to mark one as current, superseded, optional or intentionally different;
- do not pick a winner using source order, document title or model confidence alone.

When two passages appear to refer to the same NPC, location or encounter, create a proposed link for review rather than merging identities automatically.

## 6. First vertical slice

Implement in this order:

1. Pure domain types and constructors/validators for preparation, sources, passages, nodes and edges.
2. Validation for workspace ownership, unique IDs, passage references, node parent cycles and edge endpoints.
3. Source classification and review-state transitions.
4. A projection that returns only authorized GM/player-facing nodes, with tests for hidden parent/child and edge leakage.
5. Encounter phase and initiative-count event validation.
6. Asset suggestion lifecycle that cannot publish/reveal by approval alone.
7. Parser adapter interface and a manual/paste source adapter.
8. Only after domain contracts are tested: private file storage, document parsing and a basic preparation UI.

Do not begin with AI extraction, image generation, calendar notifications or multiplayer synchronization. They depend on trustworthy source, review, visibility and domain contracts.

## 7. Required tests

- Reject duplicate IDs and cross-workspace references.
- Reject a source passage that references another source or preparation.
- Reject missing source attribution for source-extracted nodes.
- Reject invalid parent references and hierarchy cycles.
- Reject edges with missing or cross-workspace endpoints.
- Preserve conflicting passages without automatic reconciliation.
- Keep GM-only and reveal-controlled content out of player projections.
- Prevent a hidden node from leaking through an otherwise visible edge or child.
- Require character IDs for character-specific visibility.
- Ensure approving an asset suggestion does not change its visibility or publish state.
- Reject invalid encounter phase references and malformed initiative-count events.
- Ensure editing a source version marks old passage locators stale rather than silently reusing them.

## 8. Explicitly deferred

- Database schema and migrations.
- Authentication, campaign membership and server-side policy implementation.
- File parsing, OCR, virus scanning and archive-bomb defenses.
- AI provider integrations and prompt design.
- Image generation, asset storage and CDN.
- Session calendar, RSVP and external notifications.
- Ruleset-specific encounter automation.
- Collaborative editing and real-time synchronization.

These remain application and infrastructure work after the pure domain contract has been validated.


## 9. Encounter-to-preparation linking

An encounter plan is attached to exactly one outline node of type `encounter` through `preparationNodeId`. The plan and node share the preparation workspace. Combatant references may point to existing preparation nodes, such as an NPC or creature, rather than copying those records into the encounter.

Use ordinary preparation edges from the encounter node to related nodes:
- `involves` for NPCs, creatures, allies, factions or objects involved;
- `located-at` for the location;
- `supports-clue` or `reveals` for clue relationships;
- `consequence-of` for an encounter caused by a prior choice or event.

The bundle validator checks workspace ownership, encounter-node type, and combatant node references. It does not infer story relationships or rewrite the GM's graph. Those edges remain explicit GM-authored data.
