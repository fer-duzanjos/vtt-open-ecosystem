# Spell Areas, Freeform Effect Paths, and Persistent Map Effects

## Status
Product requirement captured for the standalone VTT and shared RPG Core integration contracts. This is a core tabletop interaction, not merely a decorative drawing feature.

## Product goals
Players and GMs must be able to create spell visuals directly on the map without being limited to a single cone template. The system must distinguish mechanical spell geometry from purely visual animation paths, and support effects that persist and can be moved between turns.

## Two complementary authoring modes

### 1. Freeform effect paths
Allow a player or GM to draw an effect trajectory using mouse, stylus, or touch:
- Straight lines, curved paths, S-curves, loops, spirals, and closed paths.
- Configurable width, start/end caps, color, opacity, texture, glow, animation speed, and direction.
- Optional animated particles or flowing effects that travel along the path (fire, water, wind, lightning, poison gas, radiant energy, etc.).
- Optional area width around a path, creating a corridor or swept zone.
- Preview before committing; undo, redo, edit control points, reverse direction, and delete.
- Draw around a creature or obstacle, including a path that encircles a token.
- Snap-to-grid can be enabled or disabled; path length and area coverage must be measurable.
- Mobile-first drawing: finger/stylus input, touch-friendly handles, pinch zoom and pan without accidentally drawing.

The visual animation path is not automatically a D&D rules template. It may be decorative, or it may be explicitly bound to a rules-defined shape/area by the spell or GM.

### 2. Spell area templates and persistent effects
Provide reusable measured shapes:
- Circle / sphere footprint
- Cone
- Line / ray
- Rectangle
- Cylinder footprint (with optional vertical height metadata)
- Custom polygon / freeform region
- Path corridor with configurable width

A spell effect can be:
- **Instantaneous:** displayed during casting/resolution and then removed or faded.
- **Timed persistent:** remains on the map for its duration.
- **Concentration-bound:** remains active while the caster maintains concentration; ending concentration removes or deactivates the effect.
- **Movable persistent:** can be repositioned using the action or other movement rule specified by the spell.
- **Attached:** follows a token or other anchor when the spell explicitly requires it.
- **Stationary:** remains at its placed location unless the spell says otherwise.

Persisted effects need an ownership record, caster, spell identifier, ruleset, origin, geometry, current position, duration, concentration linkage, visibility permissions, and lifecycle status. They must be editable only by authorized users.

## Spell workflow
1. Player selects a spell from their character sheet.
2. The spell card shows its rules-defined targeting geometry, range, duration, concentration requirement, and available placement behavior.
3. Player chooses a placement point or draws a supported freeform geometry.
4. The map previews the area and affected grid cells/tokens, where rules and permissions allow.
5. Player confirms casting; the system records the spell use and creates the map effect.
6. On later turns, the spell's own rules determine whether the effect can be moved, by whom, how far, and using which action.
7. The effect remains synchronized with initiative/turn state and ends when its duration, concentration, dispel, or other ending condition requires it.

The map tool must not silently change spell rules. A freeform shape is permitted only when the spell or GM-authorized house rule allows it. Otherwise the interface offers the spell's prescribed geometry.

## Moonbeam (D&D 5e 2014) as an acceptance test
Implement the 2014 version, not the revised 2024 wording:
- 2nd-level evocation spell on the druid spell list.
- Range: 120 feet.
- Area: cylinder with a 5-foot radius and 40-foot height, centered on a point.
- Duration: concentration, up to 1 minute.
- Initial placement creates a persistent circular footprint with cylinder height metadata and a moonbeam visual.
- On subsequent turns, the caster can use an action to move the beam up to 60 feet in any direction.
- The effect remains active after moving; it is not deleted and recreated as an unrelated visual.
- Track caster ownership and concentration; ending concentration ends the effect.
- Track per-turn trigger eligibility so a creature entering the area for the first time on a turn or starting its turn there triggers the spell as specified by the 2014 rules.
- Use the 2014 spell text for damage, saving throw, shapechanger interaction, and upcasting. Do not import 2024 trigger timing or Magic action terminology.

The spell engine must keep mechanics separate from the rendering layer: a platform may show the cylinder as a circle on a 2D map while preserving the 40-foot vertical dimension in spell metadata.

## Rules and geometry separation
- Store canonical spell geometry and rules parameters in ruleset data, not hard-coded in the renderer.
- Geometry service calculates range, radius, path length, width, affected grid cells, and token intersections.
- Renderer handles art, textures, particles, animation, opacity, and local display preferences.
- Rules resolver handles saving throws, damage, turn triggers, concentration, duration, and movement permissions.
- The same effect can have different visual skins without changing its mechanics.
- Gridless and hex maps must remain supported; do not assume square-grid-only calculations.
- Elevation and vertical dimensions must be represented even when the current map is 2D.

## Synchronization and permissions
- Persistent effects are campaign/scene entities with stable IDs and revisions.
- Their changes synchronize to authorized participants without full-page reloads.
- Only the caster or GM (subject to campaign settings) may move, edit, or end a spell effect.
- Other players can see effects according to table visibility and ownership rules.
- A player cannot manipulate another player's spell by selecting its visual effect.
- Effects must be included in scene persistence and recover after reconnect.
- Companion integrations may expose only capabilities supported by documented host APIs; do not claim full path authoring or persistent effect support where the host does not provide it.

## Mobile requirements
- Provide a dedicated draw mode so normal map pan/zoom does not create accidental paths.
- Offer touch-friendly start/end handles and editable path points.
- Allow precise placement using numeric distance/coordinates as an alternative to finger drawing.
- Avoid tiny controls and hover-only actions.
- Provide a simplified quick-move control for persistent spell areas during combat.

## Acceptance criteria
1. A player can draw a curved S-shaped fire path on the map.
2. A player can draw a loop around a token and preview the resulting effect.
3. The path can be animated in a chosen direction without forcing it to be a mechanical area.
4. A spell-defined line or corridor can use a path geometry when authorized by its rules.
5. A Moonbeam cast creates a 5-foot-radius persistent circular footprint with 40-foot cylinder metadata.
6. The caster can move Moonbeam up to 60 feet using an action on later turns.
7. Moonbeam remains active after movement and ends when concentration ends or its duration expires.
8. The 2014 Moonbeam trigger timing is used, not 2024 rules.
9. The map preview identifies affected spaces/tokens without automatically applying damage unless the rules resolution flow confirms it.
10. Effects remain synchronized across clients and recover after reconnect.
11. Permissions restrict moving and editing persistent effects to the caster/GM.
12. Drawing and editing work on phone, tablet, mouse, and stylus.
13. Visual preferences and animation never alter the underlying spell mechanics.

## Research references
- Foundry VTT measured templates: circles, cones, rectangles, rays, placement, rotation, and movement: https://foundryvtt.com/article/measurement/
- Foundry VTT measured-template API shape types: https://foundryvtt.com/api/v12/enums/foundry.CONST.MEASURED_TEMPLATE_TYPES.html
- Roll20 drawing and text tools: freehand drawing, shapes, polygon/line tool, vertices, and styling: https://help.roll20.net/hc/en-us/articles/360039674893-Drawing-and-Text-Tools
- D&D 5e 2014 Basic Rules, Moonbeam: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells
- D&D 5e 2014 Moonbeam spell reference: https://www.dndbeyond.com/spells/2197-moonbeam

These references are used to compare user-facing interaction patterns and confirm the 2014 spell behavior. Do not copy proprietary code or assume third-party APIs support undocumented operations.
