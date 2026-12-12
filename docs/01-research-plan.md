# Research & Discovery Plan

## Objective
Phase 0 reduces product, technical, integration, and licensing uncertainty before substantial implementation begins.

## Workstreams
1. **Platform inventory:** user-visible capabilities, workflows, permissions, data portability, and documented extension points.
2. **Architecture comparison:** compare public architecture information and documented capabilities.
3. **Integration research:** identify supported APIs, SDKs, extension systems, import/export formats, and user-controlled synchronization.
4. **UX analysis:** map player and GM workflows for campaigns, characters, encounters, combat, spells, and sessions.
5. **Data model:** define entities, relationships, identifiers, validation boundaries, and game-state ownership.
6. **Licensing review:** record sources and licenses for rules references, assets, dependencies, and integrations.

## Research subjects
- Reference platform
- Foundry VTT
- Owlbear Rodeo
- MapTool

The reference platform is intentionally identified generically in project documentation.

## Methods
Prefer official documentation, public API references, public source repositories, normal authorized product use, and small prototypes. Do not use private undocumented APIs, bypass authentication, scrape restricted content, or inspect proprietary code.

## Deliverables
| ID | Deliverable | Outcome |
|---|---|---|
| R-01 | Platform Inventory | Feature and workflow matrix |
| R-02 | Architecture Comparison | Comparative technical report |
| R-03 | API Research | Integration options and constraints |
| R-04 | UX Analysis | Player and GM workflow maps |
| R-05 | Data Model | Entity and relationship specification |
| R-06 | Licensing Review | Source, license, attribution, and risk register |
| R-07 | Requirements Specification | Prioritized functional and non-functional requirements |

## Evidence standard
Each finding should include source or observation method, review date, verified behavior, limitations, confidence level, and project implication. Distinguish verified facts from hypotheses and recommendations.

## Exit criteria
Phase 0 is complete when MVP requirements are prioritized, the data model is reviewed, integration paths are documented, licensing risks are identified, major decisions are recorded as ADRs, and a thin vertical-slice plan is approved.