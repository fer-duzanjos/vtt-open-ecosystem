# Platform Analysis

## Purpose
This document defines how external VTT platforms will be evaluated as potential companion environments and how independent VTT approaches will be compared. It separates verified documentation findings from research still pending.

## Platforms in scope
- Reference platform
- Foundry VTT
- Owlbear Rodeo
- MapTool

## Initial evidence-backed findings

### Foundry VTT
The current developer API documentation describes a client-side API for game systems, add-on modules, and scripts. It explicitly distinguishes a supported Public API from a Private API used internally, and recommends package developers use the public surface. This supports investigating a dedicated adapter or module, but does not establish a general remote integration API. Source: https://foundryvtt.com/api/.
**Project implication:** evaluate an in-platform module as the first integration prototype. Keep external service communication behind documented interfaces and verify current-version API contracts before implementation.

### Owlbear Rodeo
The official extension guide documents extensions loaded through a manifest.json, an extension action that can embed a custom site, context-menu entries, popovers, custom tools, and a TypeScript SDK for communicating with the platform. Source: https://docs.owlbear.rodeo/extensions/getting-started/.
**Project implication:** an extension is a plausible companion delivery path. Prototype a minimal extension that opens a companion panel and reads or updates only data explicitly supported by the SDK.

### MapTool
Research is pending. No capability or integration mechanism is considered verified until an authoritative developer reference is identified and reviewed.

### Reference platform
Research is pending. Keep the platform identified only as **reference platform** in this repository. Record public documentation, user-visible workflows, documented extension points, permissions, and data portability without naming it.

## Comparison dimensions
| Dimension | Questions |
|---|---|
| Core tabletop | Which map, token, grid, and measurement workflows exist? |
| Character data | How are character sheets represented and maintained? |
| Rules automation | Which rules workflows are automated or manual? |
| Multiplayer | How are sessions hosted and synchronized? |
| Extensibility | Are plugins, modules, scripts, or SDKs documented? |
| APIs | Are public APIs available, and what permissions do they require? |
| Data portability | Can users import or export campaign and character data? |
| Permissions | How are GM, player, and module permissions managed? |
| Licensing | What licenses govern code, assets, and extensions? |
| UX | What are the primary player and GM workflows? |

## Evidence record
For each finding, record platform and feature, source URL or observation method, review date, verified behavior, limitations, confidence (high/medium/low), and potential project implication.

## Boundaries
Use public documentation, public source code, and behavior available through normal authorized use. Do not infer internal implementation from UI behavior alone. Do not access private endpoints or restricted data, or copy proprietary code and assets.

## Expected output
Identify companion features that can be built independently, documented integration opportunities, platform-specific adapter constraints, capabilities exclusive to the independent VTT, and questions requiring prototypes.

## Status
Partially researched. Foundry VTT and Owlbear Rodeo have initial official documentation findings; the reference platform and MapTool remain open research items.