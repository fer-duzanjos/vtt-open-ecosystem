# Project Vision

## Purpose
Encruzilhada (formerly VTT Open Ecosystem) is a modular set of digital tools for tabletop role-playing games, developed along two complementary tracks:

- **Companion track:** tools that support campaigns hosted on an existing VTT platform, using documented and authorized integration mechanisms.
- **Independent VTT track:** a standalone tabletop with its own campaign, map, token, multiplayer, and game-state capabilities.

Both tracks share the same rules engine, domain concepts, and data contracts.

## Product vision
Users should be able to manage core RPG data consistently and use it through companion utilities, an independent tabletop, and supported integrations with external platforms.

## Product components
### VTT Companion
Potential capabilities include character and progression management, spellbooks, encounter building, combat tracking, campaign utilities, import/export, and platform-specific adapters.

### Independent VTT
Potential capabilities include campaign and session management, maps, tokens, grids, measurement, fog of war, dynamic lighting, multiplayer synchronization, character sheets, chat, dice, and GM tools.

### Shared RPG Core
Shared capabilities include ruleset definitions, character data, dice and checks, combat, spells, resources, effects, inventory, validation, and event contracts.

## Principles
1. Implement rules once and reuse them.
2. Separate ruleset-specific logic from generic tabletop infrastructure.
3. Treat external integrations as replaceable adapters.
4. Do not depend on private or undocumented interfaces.
5. Keep user data portable where practical.
6. Prefer explicit domain contracts over implicit UI behavior.
7. Validate assumptions with research and prototypes.

## Initial scope
The first ruleset target is D&D 5e (2014). Prioritize character data and core combat workflows before advanced map rendering or automation.

## Success criteria
- Represent a character using a documented data model.
- Calculate ability modifiers and common checks consistently.
- Resolve attack, damage, and initiative workflows.
- Track combatants and turn order.
- Manage spell resources within the defined scope.
- Persist campaign and character data.
- Expose shared functionality to companion and VTT interfaces.
- Demonstrate at least one authorized external integration path.

## Initial non-goals
Exhaustive rules coverage, proprietary platform replication, bypassing access controls, a complete VTT before validating the core engine, and monetization are outside the initial phase.