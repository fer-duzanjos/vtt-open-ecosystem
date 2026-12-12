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
## Expanded integration findings

### Foundry VTT — public API and document model
The current Version 14 API documentation describes a client-side API for game systems, add-on modules, and scripts. It distinguishes the supported Public API from the internal Private API and explicitly discourages package developers from depending on private methods. The documentation describes a Document abstraction and more than 30 document types. Sources: https://foundryvtt.com/api/ and https://foundryvtt.com/article/users/.
**Implication:** investigate a module that operates inside a game world using documented public APIs and respects both role and document permissions. Do not infer a general remote REST API from the client-side API documentation.

### Owlbear Rodeo — room, scene, player, and permission APIs
The SDK reference documents room metadata access and updates, with a total room metadata size limit under 16 KB. The room API exposes current room permissions. The scene API exposes readiness and scene metadata. The player API exposes role, metadata, and permission checks. The permission model includes create, update, and delete permissions for supported item layers. Sources: https://docs.owlbear.rodeo/extensions/apis/room/, https://docs.owlbear.rodeo/extensions/apis/scene/, https://docs.owlbear.rodeo/extensions/reference/permission/, and https://docs.owlbear.rodeo/extensions/apis/player/.
**Implication:** Owlbear is a strong candidate for a small extension prototype, but room metadata is not a substitute for a full campaign database. Store only compact extension state there; keep authoritative character and campaign records in our own backend when needed.

### MapTool — macros, add-on libraries, and external access
RPTools documentation describes JavaScript macro support since MapTool 1.10 and distinguishes the GraalVM JavaScript macro environment from JavaScript running in HTML frames and overlays. Add-on libraries package reusable macro functionality. MapTool preferences document an Enable External Macro Access setting that enables functions accessing local files and HTTP services; this setting is off by default and the documentation warns of security risks. Sources: https://wiki.rptools.info/index.php/Introduction_to_Macro_Writing_With_Javascript, https://docs.rptools.info/blog/add-on-libraries/, and https://wiki.rptools.info/index.php/MapTool_Preferences.
**Implication:** treat MapTool integration as an opt-in, user-installed macro/add-on workflow, not as a trusted always-on remote API. Any HTTP bridge must be explicitly enabled by the GM and must minimize data and permissions.

## Updated preliminary assessment
| Platform | Documented extension surface | Preliminary companion approach | Main constraint |
|---|---|---|---|
| Foundry VTT | Public client API, modules, systems, scripts | In-platform module | Version compatibility and role/document permissions; no generic remote API established by this research |
| Owlbear Rodeo | TypeScript extension SDK, room/scene/player APIs | Extension panel plus compact metadata | SDK permissions and metadata size/lifecycle constraints |
| MapTool | JavaScript macros and add-on libraries | User-installed macro/add-on with optional HTTP bridge | External access is disabled by default and carries security risk |
| Reference platform | Research pending | Not selected | Publicly documented capabilities not yet verified |

These are preliminary findings, not final integration approvals. Each adapter still requires a version-specific capability matrix and a working proof of concept.