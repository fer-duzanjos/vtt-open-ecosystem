# System Architecture

## Status
This is a proposed architecture for discovery and validation. Technology and deployment choices are not final until recorded in Architecture Decision Records (ADRs).

## Direction
Use a modular monorepo with a shared domain core and multiple application surfaces. External platforms connect through isolated adapters; adapters must not own core rules logic.

## Target repository structure
- apps/companion — companion user interface
- apps/vtt-web — independent tabletop client
- apps/api — application API and session services
- apps/admin — optional administration interface
- packages/rpg-core — rules-agnostic domain primitives
- packages/dnd5e-2014 — D&D 5e (2014) rules implementation
- packages/character, combat, dice, inventory, spells, maps, shared
- packages/adapters — external platform adapters
- database, docs/adr, tests

Package boundaries may change after the first vertical slice.

## Layer responsibilities
- **Domain:** pure rules and domain logic, testable without a database or browser.
- **Ruleset:** ruleset-specific definitions and behavior; generic code should not hard-code D&D assumptions.
- **Application:** use cases coordinating domain operations, persistence, permissions, and events.
- **Interface:** companion and VTT clients calling application contracts.
- **Infrastructure:** database access, network transport, storage, authentication, and adapters.

## Multiplayer
The independent VTT should use an authoritative server for shared campaign state. Clients submit commands; the server validates permissions and transitions, then broadcasts accepted events. Start with simpler request/response interactions and introduce real-time transport when required by a vertical slice.

## Candidate stack
| Concern | Candidate | Status |
|---|---|---|
| Language | TypeScript | Proposed |
| Web UI | React | Proposed |
| Styling | Tailwind CSS | Proposed |
| API | Node.js / NestJS | Proposed |
| Database | PostgreSQL | Proposed |
| ORM | Prisma | Proposed |
| Real-time | Socket.IO | Proposed |
| Rendering | PixiJS | Proposed |
| Unit tests | Vitest | Proposed |
| E2E tests | Playwright | Proposed |

Avoid adding Redis or complex deployment infrastructure until a concrete requirement justifies it.

## Quality attributes
Correctness, security, portability, maintainability, observability, performance, and accessibility.

## ADR format
Record context, decision, alternatives, consequences, and status for each material architecture decision.

## Mobile-first interface architecture

Mobile usability is a product-level quality attribute and an acceptance requirement for the independent VTT MVP. The map client must support touch navigation, a map-focus mode, local overlay visibility preferences, and responsive character sheets and utility panels. Personal display preferences (such as hiding player tokens or labels) must be stored separately from shared campaign state.

Do not implement synchronization through repeating page reloads. Use incremental state updates, bounded retries, explicit loading/error states, and reconnect-safe edits. See [Mobile-First UX and AI-Assisted Creation](15-mobile-first-and-ai-worldbuilding.md).

## AI-assisted creation architecture

AI is an optional application capability behind provider-neutral text and image generation interfaces. It must remain outside rules packages and must not become authoritative for rules calculations. Generated world content is a draft until the GM approves publication; players can create or upload their own character art within campaign permissions. All generation context must respect role-based visibility, especially GM-only secrets. Credentials remain server-side, usage/cost expectations are explicit, and core VTT features must work with AI disabled.

## Localization architecture

The application must ship with English (en), Brazilian Portuguese (pt-BR), and Mexican Spanish (es-MX). Spanish UI must consistently address an individual user with tú conjugation and Mexican vocabulary, avoiding voseo and default formal usted. All user-facing strings use translation keys and locale resources; rules/domain logic remains language-neutral. Dates, numbers, times, and currency are formatted at the UI boundary. User-authored campaign content is never silently translated. See [Localization and Language Support](16-localization-and-language-support.md).