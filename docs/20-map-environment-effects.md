# Map-Linked Environmental and Atmospheric Effects

## Status
Product requirement for the independent VTT's scene and map presentation layer.

## Product goal
Maps should be able to communicate weather, atmosphere, and environmental conditions through visual layers that feel part of the scene. A GM should be able to describe rain, fog, wind, snow, clouds, dust, or magical ambience and apply a synchronized effect over the map without editing the original map image.

These effects are presentation layers by default. They must not silently change movement, visibility, checks, damage, or other game mechanics.

## Environmental effect library
Initial effect families:
- **Precipitation:** rain, drizzle, heavy rain, snow, sleet, ash, falling leaves, magical particles.
- **Atmosphere:** ground fog, mist, haze, smoke, dust, spores, magical haze.
- **Sky and weather:** cloud layers, overcast sky, drifting clouds, storm ambience, lightning flashes.
- **Wind:** directional wind streaks, blowing leaves, snow drift, dust movement, foliage response.
- **Water and surface:** ripples, flowing water accents, splashes, puddle/rain impact particles where suitable.
- **Light and ambience:** day/night tint, dawn/dusk warmth, moonlight, underwater caustics, magical glow.
- **Environmental overlays:** heat shimmer, embers, drifting sparks, bioluminescence, portal or energy ambience.

The library should be extensible through data-driven effect definitions and asset packs. Avoid bundling large paid asset libraries or requiring commercial services.

## Scene authoring workflow
1. The GM opens the scene's Environment panel.
2. The GM chooses an effect preset, such as Light Rain, Heavy Rain, Dense Fog, Snowfall, or Windy.
3. A preview is shown over the current map before applying.
4. The GM adjusts intensity, speed, direction, density, opacity, scale, color/tint, and affected region where supported.
5. The GM applies the effect to the scene or saves it as a reusable scene preset.
6. All authorized participants receive the same scene effect configuration.
7. The GM can pause, modify, layer, or remove effects without changing the underlying map image.

Support more than one compatible layer at a time, such as rain plus fog, or wind plus falling leaves. Provide conflict handling for incompatible visual presets.

## Scene and region scope
- Whole-scene effects for general weather.
- Region-bound effects for a fog bank, magical cloud, localized rain, smoke plume, or glowing area.
- Optional anchored effects that follow a scene object when explicitly configured.
- Effects must respect scene boundaries and map scaling.
- Provide a simple default workflow; advanced region masks and per-layer controls can be progressive disclosure.

## Shared state versus local presentation
- The GM controls the shared environment configuration and whether an effect is active for the scene.
- Players receive a synchronized visual representation.
- Each participant may have local accessibility/performance preferences such as reduced particles, reduced flashes, lower quality, or disabled sound.
- Local reduction must not change the shared scene state or other participants' view.
- Provide a clear reduced-motion setting and a way to disable flashing effects.

## Visual rendering and performance
- Render effects as independent scene layers; never bake them into the source map.
- Use deterministic configuration and synchronized start/state so clients see a coherent scene.
- Prefer lightweight particle systems, tiled textures, shaders, and reusable assets where practical.
- Adapt quality to device capability and user preference, especially on mobile.
- Avoid full-map high-resolution video backgrounds as the default implementation.
- Pause or reduce off-screen and background work when the scene is inactive.
- Provide graceful fallback when a device cannot render a particular effect.
- Ensure tokens, labels, grid, drawings, and controls remain readable above environmental layers.
- Effects must not block map interaction, selection, measurement, or drawing tools.

## Audio (optional extension)
- Ambient loops such as rain, wind, thunder, or forest ambience may be supported as an optional separate layer.
- Audio is off by default until the user enables it.
- Provide per-scene volume and local mute controls.
- Do not require external streaming services or paid sound libraries.

## Accessibility and user control
- Reduced motion, reduced particle density, reduced flashes, and disable sound.
- Do not encode important game information only through color or animation.
- Provide an obvious way to pause or clear environmental effects.
- Effects must not make character tokens or important map features unreadable.
- Support mobile performance and battery constraints.

## Rules integration boundary
- Visual weather is cosmetic unless the GM explicitly enables a rules module or applies a rules effect.
- If a campaign later models weather mechanically, keep mechanical weather state in the rules/domain layer and visual rendering as a projection of that state.
- Fog visuals do not automatically impose obscurement; rain visuals do not automatically impose disadvantage; snow visuals do not automatically reduce movement.
- Any mechanical consequence must be explicit, ruleset-aware, permission-controlled, and visible to the table.

## Persistence and synchronization
- Scene effects are persistent scene entities with stable IDs and revisions.
- Store preset ID, effect parameters, scope/region, layer order, active state, and optional seed/time state needed for coherent animation.
- Synchronize configuration changes, not every particle position.
- Clients render particles locally from shared configuration to reduce network traffic.
- Restore effects after reconnect and scene reload.
- Validate permissions so only authorized users can change shared scene effects.

## Acceptance criteria
1. A GM can apply rain to a map without modifying the source map image.
2. Rain is visible to all authorized participants and remains synchronized after reconnect.
3. The GM can adjust rain intensity and pause or remove it.
4. A GM can layer compatible rain and fog effects.
5. A localized fog bank can be restricted to a region of the map.
6. Wind direction changes the movement of suitable visual particles.
7. Players can reduce motion, particle density, and flashes locally without changing shared state.
8. Environmental layers do not obscure tokens, labels, or map controls by default.
9. Effects degrade gracefully on low-powered mobile devices.
10. Cosmetic weather never changes game mechanics unless a separate explicit rules effect is enabled.
11. Scene effects persist independently of the underlying map image.
12. The system does not require paid assets, external APIs, or paid hosting for its basic visual library.

## Architectural boundary
Scene environment configuration belongs to the map/scene domain. Rendering belongs to the client presentation layer. Optional mechanical weather rules belong to the selected ruleset package. Keep these responsibilities separate so the same scene can be rendered differently on capable devices without changing gameplay.
