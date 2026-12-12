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