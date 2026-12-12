# Mobile-First UX and AI-Assisted Creation

## Status
Product requirements captured; implementation is planned. These requirements must shape the independent VTT architecture and its acceptance criteria, not be postponed as cosmetic polish.

## Product principles
- Mobile is a first-class gameplay surface, not a reduced desktop layout.
- The map remains usable at phone sizes and under touch input.
- The GM owns shared campaign canon and controls what becomes visible to players.
- Players can create and personalize their own character presentation within campaign permissions.
- AI is an optional creative assistant. It must never silently change rules, campaign canon, character mechanics, or shared state.
- The app remains useful when AI services are unavailable or disabled.

## Mobile gameplay requirements

### Map focus and overlays
- Provide a map-focus mode that hides nonessential interface chrome.
- Provide independent visibility controls for player tokens, token labels, status markers, nameplates, portraits/avatars, measurement overlays, and other map annotations where applicable.
- Include a quick toggle to hide player icons/tokens without deleting, moving, or changing their underlying state.
- Preserve the GM's ability to show/hide overlays separately from each player's local display preferences when appropriate.
- Remember local display preferences per device/user; do not broadcast a personal visibility preference to the whole table.
- Ensure controls remain reachable without obscuring the active map.

### Touch and responsive interaction
- Support pinch-to-zoom, two-finger pan where feasible, and one-finger token interaction with clear mode separation to prevent accidental movement.
- Provide a fit-to-map action, recenter action, and accessible zoom controls.
- Use touch targets sized for fingers and avoid hover-only actions.
- Character sheets, inventory, spell lists, chat, and initiative should open in mobile-friendly drawers or full-screen views rather than narrow desktop panels.
- The map should retain useful screen area when side panels are open.
- Support portrait and landscape orientations; do not require landscape for basic play.
- Avoid oversized token/portrait overlays that cover meaningful map areas.
- Respect device safe areas and virtual keyboard behavior.

### Reliability and performance
- Never use a repeating full-page refresh as a data synchronization strategy.
- Fetch only changed records/events; use explicit loading states and bounded retries.
- Avoid request loops when opening character sheets. A failed request must settle into a recoverable error state with a retry action.
- Preserve unsaved edits and prevent duplicate submissions during reconnects.
- Use optimistic UI only where rollback is safe and clearly handled.
- Lazy-load noncritical panels and media; keep map interaction responsive on mid-range phones.
- Provide graceful reconnect behavior and a clear offline/connection state.
- Test on narrow screens, touch input, slow networks, and interrupted connections.

## AI-assisted worldbuilding and character creation

### GM creation workspace
An optional AI workspace may help the GM draft:
- World concepts, geography, cultures, factions, histories, locations, and points of interest.
- NPC concepts, motivations, relationships, dialogue drafts, and visual briefs.
- Quests, rumors, encounters, handouts, and session recaps.
- Campaign-specific descriptions and structured records that can be edited before publication.

Generated content must be presented as a draft. The GM can edit, accept, reject, regenerate, version, and publish it. Only GM-approved content enters shared campaign canon or becomes visible to players.

### Player character studio
Players may use an optional image-generation workflow to create a visual representation of their own character:
- Start from a structured character brief and user-provided creative direction.
- Support iteration and variants, with the player choosing the final image.
- Allow image upload as an alternative to generation.
- Store attribution/provenance and the player's permission to use the image in the campaign.
- Respect campaign content rules and GM moderation settings.
- Do not let generated art overwrite character mechanics or the canonical character record.

The player should control their own character portrait/token appearance unless the GM has explicitly configured a different permission model. A GM may set campaign-wide visual constraints and approve public/shared assets.

### Dynamic campaign context
AI assistance should use scoped, permission-aware context:
- GM-only notes remain private to the GM.
- Player-visible lore contains only content the GM has published.
- A player request must not reveal hidden NPC motives, secret locations, unrevealed plot events, or other GM-only information.
- Character-specific private notes remain private unless explicitly shared.
- Context retrieval must be scoped to the campaign, user role, and resource permissions.

### AI architecture and cost controls
- Keep the AI layer provider-agnostic behind explicit interfaces for text generation and image generation.
- AI must be optional and disabled by default until a provider is configured.
- Prefer free/open-source and local options where practical, but do not promise that hosted inference or image generation is free.
- Do not bundle paid API usage or create surprise charges. Clearly show provider, estimated cost where available, and the account/key responsible before a generation request.
- Never commit API keys, expose them to browser clients, or store them in plaintext in campaign data.
- Support user-provided provider credentials through secure server-side configuration; document any local-only development mode separately.
- If a configured service is unavailable, all non-AI campaign and VTT features continue working.
- Store prompts and generated assets only according to explicit campaign settings and retention policy.
- Keep provider-specific code out of RPG rules packages.

## Permissions and safety model
- Separate ownership, editing, approval, and visibility permissions.
- The GM controls campaign-wide world canon and shared NPC/encounter publication.
- Players may edit their own character details and appearance within GM-defined constraints.
- Shared character mechanics remain validated by the rules engine; AI suggestions are never authoritative rules results.
- Provide review before AI-generated material is published to other participants.
- Keep an audit trail for accepted/rejected generated campaign content and significant edits.
- Make it clear when content is AI-generated or AI-assisted.

## Proposed application surfaces
- **GM World Studio:** campaign bible, world map notes, factions, NPCs, quests, secrets, generated drafts, approval and publishing.
- **Player Character Studio:** character brief, portrait/token creation, uploads, revisions, and approval status.
- **Mobile Table:** map focus, per-user overlay visibility, touch controls, compact sheets, and reconnect status.
- **AI Gateway:** provider-neutral text/image generation contracts, secure server-side credentials, usage limits, and cost visibility.

## Acceptance criteria for the mobile-first VTT
1. A player can join a session and view, pan, and zoom the map on a phone.
2. A player can hide player icons/tokens and other visual overlays locally without changing shared game state.
3. A player can open and use a character sheet without repeated reloads or infinite loading.
4. A player can make and save a character-sheet edit on mobile without losing it during a transient reconnect.
5. A GM can open and operate core session controls on a phone.
6. Portrait and landscape layouts remain usable, with no essential action dependent on hover.
7. The interface remains responsive on a constrained mobile network and exposes recoverable errors.
8. The same critical flows are covered by automated responsive/touch tests and a manual real-device test checklist.

## Acceptance criteria for AI-assisted creation
1. A GM can draft world and NPC content, edit it, and explicitly approve publication.
2. A player can draft and iterate a character image, select a final version, or upload their own image.
3. Private GM information is never included in player-facing generation context.
4. AI-generated suggestions do not silently modify character mechanics or shared campaign canon.
5. AI can be disabled without breaking the VTT.
6. Provider configuration, credential handling, and usage/cost expectations are explicit.
7. Generated assets and content have provenance and permission metadata.

## Delivery sequence
1. Establish responsive layout and touch interaction foundations before the standalone VTT MVP is considered complete.
2. Implement map focus and local overlay visibility controls as part of the first usable map slice.
3. Implement stable sheet loading, incremental synchronization, save/reconnect handling, and error recovery before adding complex mobile features.
4. Add GM World Studio as structured draft/edit/approve workflows without AI first.
5. Add the player character visual studio with upload and asset management.
6. Add optional text-generation and image-generation provider adapters behind the AI Gateway.
7. Add permission-scoped campaign context and generation workflows after the underlying authorization model is tested.

## Explicit non-goals for the first release
- No AI-generated content is automatically canonical.
- No AI is required to start or run a session.
- No mandatory paid AI subscription or bundled metered API.
- No automatic replacement of player-authored character art.
- No desktop-only workflow for essential gameplay.
