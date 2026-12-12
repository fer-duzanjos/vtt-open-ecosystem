# Encruzilhada

A virtual tabletop built for one online D&D group, with RPG tools and shared D&D 5e rules packages (2014 and 2024). Formerly named VTT Open Ecosystem.

## Vision

Build companion tools for existing virtual tabletop platforms through documented and authorized integration mechanisms, alongside an independent VTT. Both tracks share a common rules engine and domain model so rules are implemented once and exposed through multiple interfaces and adapters.

## Project principles
- Independent implementation based on documented requirements and authorized interfaces.
- Shared core: avoid duplicating rules across applications.
- Modular architecture: separate rules, persistence, integrations, and user interfaces.
- Interoperability through documented APIs, official SDKs, authorized scripts, and portable import/export.
- English-language documentation and clear contribution practices.
- Initial ruleset: D&D 5e (2014), subject to licensing review.

## Planned components
| Component | Purpose |
|---|---|
| RPG Core Engine | Rules, dice, characters, combat, spells, conditions, and inventory |
| Session Preparation | Source-aware adventure preparation, scene graph, visibility and review contracts |
| VTT Companion | Campaign, character, spell, and encounter utilities |
| Independent VTT | Maps, tokens, multiplayer, fog of war, lighting, chat, and dice |
| Shared Data Layer | Common models and synchronization contracts |

## Proposed technology
Candidate stack: TypeScript, React, Node.js/NestJS, PostgreSQL, Prisma, Socket.IO, PixiJS, Vitest, and Playwright. These choices remain proposals until validated and recorded as architecture decisions.

## Repository structure
```text
apps/ (companion, vtt-web, api, admin)
packages/ (rpg-core, session-preparation, dnd5e-2014, dnd5e-2024, adapters, ...)
apps/vtt-web/ (the web app)
supabase/ (database migrations and authorization tests)
docs/ (including adr/)
```

Implemented packages include `packages/rpg-core/`, `packages/dnd5e-2014/`, `packages/dnd5e-2024/`, and the initial pure-domain `packages/session-preparation/`. The read-only companion prototype lives in `apps/companion-owlbear/`. The database foundation for the first independent VTT slice lives in `supabase/`, and the web app in `apps/vtt-web/`.

## Current status
**RPG and preparation domain foundations.** The session preparation package validates source registries, passage provenance, hierarchical scene nodes, relationship edges, review status, and player-safe projections. Player projections omit source-document metadata and excerpts. Encounter planning and its runtime lifecycle track objectives, phases, triggers, event history, and explicit GM resolution without assuming victory from hit points. Encounter plans link to outline nodes and reuse existing NPC, creature, location and clue nodes through explicit graph edges. Story route analysis follows explicit clue, scene, alternative-path and player-choice links without enforcing mandatory clues or selecting canon. Source-linked asset suggestions validate their preparation references, require spatial briefs for tactical maps, and keep approval separate from player visibility. The live-session runtime tracks navigation, skipped/completed beats, clue discovery and explicit reveals with revision checks and player-safe projections. It is a pure domain package; no file upload/parser, database, AI extraction, or user interface is implemented yet. GitHub Actions builds and tests all domain packages.

**First VTT slice: database foundation.** Supabase migrations define campaigns, memberships, characters, scenes, tokens and scene events with row level security, GM/player commands and an idempotent, revision-checked token move. Database tests cover authorization, concurrency and hidden-token privacy on PostgreSQL. 

**Web app (week 1).** `apps/vtt-web/` is a React/Vite app in Brazilian Portuguese: Discord sign-in, campaign list and creation, invitation links, member roster and character creation with a per-character D&D edition. Browser tests run the whole GM-and-player flow against a local Supabase stack on desktop and mobile viewports. Maps, tokens on screen, realtime updates, dice and sheets come in the next weeks.

## Documentation
- [Project vision](docs/00-project-vision.md)
- [Research plan](docs/01-research-plan.md)
- [Platform analysis](docs/02-platform-analysis.md)
- [Architecture](docs/03-architecture.md)
- [Initial data model](docs/04-data-model.md)
- [D&D 5e (2014) rules scope](docs/05-dnd5e-2014-rules.md)
- [Integration strategy](docs/06-integration-strategy.md)
- [Licensing](docs/07-licensing.md)
- [Development roadmap](docs/08-development-roadmap.md)
- [Glossary](docs/09-glossary.md)
- [Initial research findings](docs/10-initial-research-findings.md)
- [Adapter capability contract](docs/11-adapter-capability-contract.md)
- [Free-first development policy](docs/12-free-first-development.md)
- [Owlbear prototype validation](docs/13-owlbear-prototype-validation.md)
- [RPG Core Engine foundation](docs/14-rpg-core-engine-foundation.md)
- [Mobile-first UX and AI-assisted creation](docs/15-mobile-first-and-ai-worldbuilding.md)
- [Localization and language support](docs/16-localization-and-language-support.md)
- [Character-to-token state synchronization](docs/17-character-token-synchronization.md)
- [Spell areas and freeform effects](docs/18-spell-areas-and-freeform-effects.md)
- [Character forms and alternate modes](docs/19-character-forms-and-modes.md)
- [Map-linked environmental effects](docs/20-map-environment-effects.md)
- [D&D 5e (2014) class feature systems](docs/21-dnd5e-2014-class-feature-systems.md)
- [Character creation and import pipeline](docs/22-character-creation-and-import-pipeline.md)
- [Application security baseline](docs/23-application-security.md)
- [In-session learning assistant](docs/24-in-session-learning-assistant.md)
- [D&D 5e content catalog and character creation](docs/25-dnd5e-content-catalog.md)
- [Player feedback discovery log](docs/26-player-feedback-discovery.md)
- [Campaign world entities and character belonging](docs/27-campaign-world-entities-and-character-belonging.md)
- [Product inspiration review](docs/28-product-inspiration-review.md)
- [Delivery readiness audit](docs/29-delivery-readiness-audit.md)
- [Session Preparation Studio and Campaign Calendar](docs/30-session-preparation-studio-and-campaign-calendar.md)
- [Session preparation domain contracts](docs/31-session-preparation-domain-contracts.md)
- [Encounter linking and story graph](docs/32-encounter-linking-and-story-graph.md)
- [Story clues, player choices and consequences](docs/33-story-clues-choices-consequences.md)
- [Asset suggestion lifecycle](docs/34-asset-suggestion-lifecycle.md)
- [Live session runtime](docs/35-live-session-runtime.md)
- [Text source ingestion](docs/36-text-source-ingestion.md)
- [First vertical-slice data and persistence contract](docs/37-first-slice-data-persistence-contract.md)
- [First vertical slice: database foundation](docs/38-first-slice-database.md)

### Architecture Decision Records
- [ADR 001 — First deployable vertical-slice architecture (accepted)](docs/adr/001-first-vertical-slice-architecture.md)

## Contributing
Document proposals that affect architecture, data contracts, or licensing before implementation. Keep evidence, assumptions, and decisions clearly distinguished.

## Disclaimer
This is an independent project. Third-party platform names, trademarks, APIs, SDKs, rules references, and other materials remain the property of their respective owners and are subject to their own terms and licenses.
