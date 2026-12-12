# VTT Open Ecosystem

An independent virtual tabletop ecosystem, RPG tools, and a shared D&D 5e (2014) rules engine.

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
| VTT Companion | Campaign, character, spell, and encounter utilities |
| Independent VTT | Maps, tokens, multiplayer, fog of war, lighting, chat, and dice |
| Shared Data Layer | Common models and synchronization contracts |

## Proposed technology
Candidate stack: TypeScript, React, Node.js/NestJS, PostgreSQL, Prisma, Socket.IO, PixiJS, Vitest, and Playwright. These choices remain proposals until validated and recorded as architecture decisions.

## Repository structure
```text
apps/ (companion, vtt-web, api, admin)
packages/ (rpg-core, dnd5e-2014, character, combat, dice, inventory, spells, maps, shared, adapters)
database/
docs/ (including adr/)
tests/
```

Implemented so far: `apps/companion-owlbear/`, `packages/rpg-core/`, and `packages/dnd5e-2014/`. Other listed directories remain planned.

## Current status
**Phase 1 — RPG Core Engine (foundation started).** The repository now contains a read-only companion prototype, a system-agnostic dice package, and an initial D&D 5e (2014) calculation package. Automated builds and unit tests are being added incrementally. Live browser validation is still pending.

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

## Contributing
Document proposals that affect architecture, data contracts, or licensing before implementation. Keep evidence, assumptions, and decisions clearly distinguished.

## Disclaimer
This is an independent project. Third-party platform names, trademarks, APIs, SDKs, rules references, and other materials remain the property of their respective owners and are subject to their own terms and licenses.
