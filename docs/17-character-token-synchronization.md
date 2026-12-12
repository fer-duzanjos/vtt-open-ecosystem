# Character-to-Token State Synchronization

## Status
Product and architecture requirement captured. This is a core gameplay capability for the independent VTT and a capability that companion adapters may expose only when the host platform supports it through documented APIs.

## Product goal
A character sheet and its map token must not require players or the GM to maintain the same mechanical state twice. Changes to authoritative character data should update the token presentation automatically, and supported token controls should update the same character data.

Example: when a player character reaches 0 current hit points, the token should immediately show the configured unconscious/down state without requiring someone to open a token menu and manually set a marker or numeric status.

## Canonical state and derived presentation
- Character mechanics are the source of truth: current, maximum, and temporary hit points; conditions; death-save state; exhaustion; concentration; resources; and other ruleset data.
- A token is a scene representation of a character or creature, not a second independent copy of the character sheet by default.
- Token presentation is derived from canonical character state through ruleset-aware mappings.
- Token-local visual preferences (scale, portrait crop, nameplate, bar visibility, marker visibility, tint, and display mode) are presentation settings, not mechanics.
- Hiding a marker or bar locally must never remove a condition, alter hit points, or change what other players see.
- Explicit GM presentation overrides may control what is visible to the table, but must not silently rewrite character mechanics.

## Required automatic behavior
For D&D 5e (2014), the first integration should include:
- Current HP and maximum HP reflected in the token's health bar or compact health display.
- Temporary HP shown separately or through a clearly distinguishable indicator; it must not be merged into current HP.
- At 0 current HP, automatically derive the unconscious/down presentation and expose death-save tracking when applicable.
- When HP rises above 0, remove only the derived 0-HP unconscious presentation; do not remove unrelated conditions such as poisoned, restrained, or frightened.
- Stable and dead states must remain distinguishable from merely reaching 0 HP.
- Conditions applied or removed on the sheet should update token markers, and condition changes made through an authorized token HUD should update the character record.
- Exhaustion level and other valued conditions must preserve their numeric level rather than being reduced to a simple on/off marker.
- Updates should propagate to every token instance linked to the same character where the campaign's linkage mode says they share state.

The exact visual treatment (lying-down art, rotation, grayscale, overlay icon, border, or compact status badge) should be configurable. Do not assume every token image can be rotated or replaced safely.

## Linked and independent token instances
Support explicit linkage modes:
1. **Linked character token:** represents the canonical character. Mechanical changes are shared by every linked token instance in every scene.
2. **Independent/synthetic token actor:** has its own mechanical state, useful for duplicated monsters, summoned copies, illusions, or temporary scene-specific versions.
3. **Presentation-only token:** displays a character or creature reference but cannot write mechanical changes back.

The UI must make the selected mode visible and understandable. Never silently convert an independent token into a linked one or vice versa.

## Event and synchronization contract
- Character domain services emit typed state-change events (for example `hit-points.changed`, `condition.added`, `condition.removed`, `death-state.changed`).
- A token projection service maps those events to token bars, markers, badges, and optional visual states.
- Token HUD edits call the same domain services used by the character sheet; the HUD is not a parallel rules engine.
- Use stable character IDs, token IDs, scene IDs, event IDs, and revision/version numbers.
- Make updates idempotent and deduplicate repeated events.
- Prevent feedback loops: a projected token update must not be interpreted as a new player edit and written back as another character update.
- Resolve concurrent edits using explicit version checks and a visible conflict/retry path; never silently discard a sheet edit.
- Support incremental event-driven synchronization. Do not use periodic full-page reloads or polling loops as the primary sync mechanism.
- Offline changes must be queued only where safe, then reconciled with conflict detection on reconnect.

## Permissions and privacy
- A player may update only characters and token instances they control.
- The GM may configure linkage, token projection rules, and campaign-wide visibility.
- A player's local display preferences remain local to that player/device.
- Private character notes, GM-only data, and hidden conditions must not leak through public token metadata, logs, or player-facing events.
- Companion adapters must use only documented and authorized host APIs. If a host cannot support two-way synchronization or a particular status projection, report that capability honestly and degrade gracefully.

## Mobile requirements
- Health and condition indicators must remain legible on small screens without making tokens oversized.
- Tapping a token should provide quick access to a compact health/condition panel and the character sheet.
- Status indicators must not obscure the token art or map-critical information; support local hiding and a map-focus mode.
- Do not require hover, tiny context-menu targets, or a multi-step token configuration flow for routine HP changes.

## Acceptance criteria
1. Editing current HP on the character sheet updates all linked token health displays without manual token edits.
2. Editing HP through an authorized token health control updates the character sheet and other linked tokens.
3. Reducing current HP to 0 automatically displays the configured unconscious/down state.
4. Healing above 0 removes the derived 0-HP state without clearing unrelated conditions.
5. Stable, dead, and unconscious states are represented distinctly.
6. Conditions and valued conditions synchronize in both directions where supported.
7. Independent token actors do not modify the original character.
8. Local marker/bar visibility preferences never change shared mechanical state.
9. Repeated events do not cause loops, duplicate changes, or periodic page reloads.
10. A disconnected client can recover without losing unsaved character edits.
11. Permissions prevent unauthorized players from changing another character's sheet through token controls.
12. Companion integrations clearly expose unsupported host capabilities rather than pretending synchronization is available.

## Research references
- Foundry Virtual Tabletop: token documentation describes represented Actors and linked actor data, including shared resource pools across linked tokens: https://foundryvtt.com/article/tokens/
- Foundry Virtual Tabletop: active effects documentation describes token status toggles creating/removing effects on the Actor: https://foundryvtt.com/article/active-effects/
- Roll20: token features describe linking token bars to character attributes so changes in either location update the other: https://wiki.roll20.net/Token_Features
- Roll20: linking tokens to character sheets documents the setup and distinction between character-linked tokens and independent generic NPC tokens: https://wiki.roll20.net/Link_Token
- Owlbear Rodeo: extension metadata is shared through namespaced metadata on scene items and players; extensions must avoid key collisions: https://docs.owlbear.rodeo/extensions/reference/metadata/

These references inform product behavior and integration patterns. They do not authorize copying proprietary implementation or using undocumented/private APIs.

## Initial RPG Core implementation

The first provider-neutral projection module is implemented in `packages/rpg-core/src/token-projection.ts`.

- `projectCharacterStateToToken` derives HP bar values, status markers, unconscious/dead presentation state, and active-form appearance from canonical character mechanics.
- A character at 0 HP is projected as unconscious unless a dead condition is explicitly present.
- Duplicate condition markers are removed; dead takes precedence over unconscious.
- `applyTokenLocalDisplayPreferences` filters visible status markers and controls local HP bar, nameplate, and token visibility without mutating shared mechanics.
- Input validation rejects invalid HP values and unsupported condition identifiers.
- Unit tests cover 0 HP, death precedence, alternate-form appearance, local visibility, and invalid input.

This is a pure projection layer, not yet a live token adapter. No multiplayer transport or platform-specific token update has been connected. The next integration step is to feed authoritative character events into this projection and apply it through a permission-checked adapter.
