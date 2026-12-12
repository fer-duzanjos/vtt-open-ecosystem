# Development Roadmap

## Phase 0 — Research & Discovery
**Goal:** reduce uncertainty and approve the initial architecture and MVP.

Work includes platform inventory and comparison, authorized integration research, UX workflow analysis, initial data model, ruleset and licensing review, MVP requirements, and Architecture Decision Records.

Exit criteria: prioritized requirements, reviewed data model, feasible integration plan, documented licensing constraints, and approved vertical-slice plan.

## Phase 1 — RPG Core Engine
**Goal:** implement a testable rules foundation.

Initial capabilities: ability scores and modifiers, proficiency bonus, skills and saving throws, dice engine, character data and validation, attack and damage calculations, initiative, basic combat state, and spell slot resources.

Deliverable: a tested domain package with documented contracts and no dependency on a specific UI.

## Phase 2 — VTT Companion
**Goal:** provide useful tools around existing VTT workflows.

Candidate capabilities: character manager, spellbook manager, encounter builder, combat tracker, campaign utilities, and a first authorized adapter or import/export workflow.

## Phase 3 — Independent VTT MVP

Localization is part of the first usable interface: English, Brazilian Portuguese, and Mexican Spanish (es-MX, tú conjugation) must cover critical gameplay flows from the first public MVP. See [Localization and Language Support](16-localization-and-language-support.md).
**Goal:** deliver a small but complete, mobile-first tabletop session workflow.

Mobile acceptance is part of this phase, not a later enhancement: responsive/touch map navigation, map-focus mode, local token/overlay visibility toggles, compact character sheets, stable incremental synchronization, and recoverable reconnect/error states are required. See [Mobile-First UX and AI-Assisted Creation](15-mobile-first-and-ai-worldbuilding.md).

Candidate capabilities: campaign/session creation, map upload and display, grid and token placement, basic movement and measurement, player/GM roles, shared session state, chat and dice, and character sheet connection.

## Phase 4 — Advanced VTT and Creative Tools
Add GM worldbuilding workspace, NPC/quest drafting, player character visual studio, image uploads, and optional provider-neutral AI text/image generation. All generated material remains a draft until explicitly approved; role-scoped context must protect GM secrets. AI is optional and usage/cost must be transparent. See [Mobile-First UX and AI-Assisted Creation](15-mobile-first-and-ai-worldbuilding.md).

Fog of war, dynamic lighting and vision, advanced map layers, robust permissions, reconnection resilience, expanded GM tools, and performance optimization.

## Phase 5 — Ecosystem Integration
Additional platform adapters, import/export formats, cross-application workflows, expanded ruleset support, and a community contribution model.

## Initial rules-and-character MVP acceptance criteria
Character creation and persistence, ability score management, automatic modifiers, skill checks, saving throws, attack rolls, damage application, initiative, combat turn progression, and spell slot tracking.

The rules-and-character MVP is an earlier milestone and should not be confused with the independent VTT MVP.

## Delivery approach
Build thin vertical slices. Each slice should include domain logic, persistence where needed, a usable interface, automated tests, and documentation. Avoid broad infrastructure before a user workflow requires it.