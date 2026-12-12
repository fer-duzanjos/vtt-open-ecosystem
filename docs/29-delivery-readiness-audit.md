# Delivery Readiness Audit

**Review date:** 2026-12-12  
**Scope:** Repository work that can be validated through GitHub and CI.  
**Overall status:** Core packages have a passing automated baseline. The repository is not yet a usable standalone VTT or a public release candidate.

## Verified automated checks

The following GitHub Actions runs completed successfully for the relationship-history implementation commit:
- Rules Packages CI: all three matrix jobs passed — RPG Core, D&D 5e (2014), and D&D 5e (2024).
- Owlbear Companion CI: extension build and core package tests passed.
- Security Analysis: CodeQL completed successfully.
- Dependency Review was skipped because the run was triggered by a push; it is configured to run on pull requests.

This verifies compilation and the tests included in the repository at that commit. It is not a penetration test, rules certification, browser compatibility audit, or live multiplayer test.

## Capability inventory

### Implemented and covered by automated tests

| Area | Current capability | Boundary |
|---|---|---|
| RPG Core | Dice, combat turn sequencing, resources, character states, map effects, scene environment, token projection, content catalog, world entities/relationships/character links/timeline | Domain logic only; no persistence or complete application |
| World model | Typed entities, directional relationships, character links, visibility projection, dated timeline, relationship closure with historical event | No GM editor, player proposal UI, server authorization, or database |
| D&D 5e (2014) | Character/rules foundations including ability calculations, checks, saves, attacks, damage, HP, death saves, resources, class feature foundations, Wild Shape/Rage and spellcasting data contracts | Not exhaustive rules coverage; several feature interactions and content data remain incomplete |
| D&D 5e (2024) | SRD catalog metadata, character build validation, background/ability-score creation, language selection | Catalog entries marked metadata-only are not complete rules implementations |
| Companion | Read-only extension prototype with connection/room/scene readiness status | Live in-room validation remains pending; no write operations or persistent campaign data |
| First-slice database | Supabase migrations for campaigns, memberships, characters, scenes, tokens and scene events; RLS; GM/player commands; idempotent revision-checked token move; player-safe snapshot ([details](38-first-slice-database.md)) | Tested on plain PostgreSQL with an auth shim; no Supabase stack run, maps, realtime or web client yet |
| Security baseline | CodeQL workflow, dependency review on PRs, Dependabot, security guidance | No independent audit or penetration test |

### Specified but not yet implemented as a usable workflow

- Campaign/world persistence, account and role management, server-side authorization beyond the first-slice database foundation.
- GM world studio for locations, factions, relationships, timeline and visibility.
- Character studio that links characters to world origins, memberships and histories.
- Native interactive character sheets connected to the rules packages.
- Campaign/session creation, shared map, grid, token placement and movement.
- Multiplayer synchronization, reconnect handling, chat, voice/video.
- Fog of war, vision, dynamic lighting and map rendering.
- Token-preparation editor and batch export workflow.
- Mobile-first live tabletop interface.
- Production import/export pipelines and user-facing companion utilities.

## Release gates

A first usable independent VTT MVP should not be called complete until all of the following are true:

1. A user can create a campaign and invite/join a player.
2. A GM can upload a map, configure a grid, place tokens and save a scene.
3. GM and player views show only authorized information.
4. Players can move tokens and see synchronized state with recoverable disconnects.
5. A session supports chat and dice rolls with a visible history.
6. A character can be linked to a campaign and its ruleset without mixing D&D 2014 and 2024 rules.
7. The critical flows work on supported desktop and mobile browsers.
8. Automated tests cover authorization boundaries, synchronization, persistence and critical UI flows.
9. Licensing and third-party asset handling are reviewed before public distribution.

## Immediate technical follow-ups

1. Continue domain tests for relationship changes, world visibility, and historical character affiliations.
2. Add persistence and server authorization before any player-facing world data is exposed.
3. Select and document a minimal browser-first application stack through an architecture decision record.
4. Build one end-to-end vertical slice: create campaign → create character → create scene → place token → join as player → move token → reconnect.
5. Keep D&D 2014 and 2024 packages independent and add cross-package tests that prevent accidental ruleset mixing.
6. Resolve the open Dependabot pull requests through their own CI/review rather than merging dependency changes blindly.

## Known validation limitations

- The live companion test still requires a real browser session in the target host.
- The project has no deployed backend or production environment.
- Passing CodeQL does not mean the system is secure; the security baseline explicitly remains an engineering checklist.
- Rules coverage is incremental and must be reviewed against the appropriate licensed/reference sources before being described as complete.
- No local-machine test was performed in this review; automated GitHub Actions were used.

## Definition of done for the current foundation milestone

- RPG Core, D&D 5e (2014), and D&D 5e (2024) compile and pass their repository test suites in CI.
- Companion extension builds and its included core tests pass in CI.
- CodeQL completes successfully.
- Documentation distinguishes implemented domain contracts from planned application workflows.
- Outstanding live validation and product gaps are recorded rather than represented as completed.
