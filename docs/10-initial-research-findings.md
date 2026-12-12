# Initial Research Findings

**Research date:** 2026-12-12  
**Phase:** 0 — Research & Discovery  
**Status:** Initial findings; not a complete platform audit.

## 1. Foundry VTT — developer API
Official source: https://foundryvtt.com/api/
The official API documentation describes a client-side API intended for game systems, add-on modules, and scripts. It distinguishes the supported Public API from the Private API used internally and recommends package developers use the Public API. Private API use is explicitly discouraged because it is unsupported and may change without compatibility guarantees.
**Verified implication:** a platform-specific module is a reasonable research candidate. This source does not by itself prove that a standalone external companion can access all campaign data remotely.
**Next checks:** identify supported document types, lifecycle hooks, permissions, module packaging, version compatibility, and any documented external communication options.

## 2. Owlbear Rodeo — extensions and SDK
Official source: https://docs.owlbear.rodeo/extensions/getting-started/
The extension guide documents an extension entry point described by manifest.json; extension actions that open a custom site in an embedded iframe; custom context-menu items and popovers; custom toolbar tools and tool modes; and a TypeScript SDK used by extensions to communicate with the platform.
**Verified implication:** an extension-based companion interface is a plausible integration route. The existence of an SDK does not mean every internal object or operation is available; each capability must be checked against the SDK reference.
**Next checks:** inspect SDK methods, room/scene data access, read/write boundaries, permission model, extension distribution, and versioning.

## 3. D&D 5e (2014) — SRD 5.1 license
Official source: https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf
The SRD 5.1 legal information states that the document is provided under Creative Commons Attribution 4.0 International (CC BY 4.0) and supplies a specific attribution statement to include in works using SRD material.
Required attribution supplied in the SRD:
> This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.
The SRD also says not to include other attribution regarding Wizards beyond that specified statement, while allowing a compatibility statement such as “compatible with fifth edition” or “5E compatible.”
**Verified implication:** SRD 5.1 is a viable candidate source for the 2014 rules implementation if the project follows CC BY 4.0 and preserves the required attribution. This does not grant rights to non-SRD books, settings, characters, artwork, or other excluded material.
**Next checks:** define how attribution appears in the application and repository, track source provenance for imported rules data, and select a separate license for original project code.

## 4. Open research items
- Reference platform: public documentation, user-visible workflows, extension mechanisms, permissions, and data portability.
- MapTool: authoritative documentation for macros, scripting, extensibility, and supported integration boundaries.
- Foundry VTT: detailed public API contracts and supported version policy.
- Owlbear Rodeo: detailed SDK capabilities and permission boundaries.
- Dependency and asset licensing: inventory all third-party code and media before distribution.

## 5. Research discipline
Findings in this document are limited to the cited official sources. An integration is not approved merely because a platform has an extension system. Each adapter requires a capability matrix, permission review, version compatibility plan, and a small authorized prototype.
## 6. Expanded platform integration research

### Foundry VTT — public API and document model
Official sources: https://foundryvtt.com/api/ and https://foundryvtt.com/article/users/
The current Version 14 API documentation describes a client-side API for game systems, add-on modules, and scripts. It distinguishes the supported Public API from the internal Private API and discourages package developers from depending on private methods. The documentation describes a Document abstraction and more than 30 document types. Foundry's user and permission documentation describes role permissions and document-level permissions.
**Project implication:** investigate an in-platform module using documented public APIs and respecting role/document permissions. This research does not establish a general remote REST API.

### Owlbear Rodeo — room, scene, player, and permission APIs
Official sources: https://docs.owlbear.rodeo/extensions/apis/room/, https://docs.owlbear.rodeo/extensions/apis/scene/, https://docs.owlbear.rodeo/extensions/reference/permission/, https://docs.owlbear.rodeo/extensions/apis/player/
The SDK reference documents room metadata access and updates, with a total room metadata size limit under 16 KB. Room APIs expose current permissions; scene APIs expose readiness and scene metadata; player APIs expose role, metadata, and permission checks. The permission model includes create, update, and delete permissions for supported item layers.
**Project implication:** Owlbear is a strong candidate for a small extension prototype. Room metadata is not a substitute for a full campaign database; use it only for compact extension state and keep authoritative records in our own backend when needed.

### MapTool — macros, add-on libraries, and external access
Official/community-maintained RPTools documentation: https://wiki.rptools.info/index.php/Introduction_to_Macro_Writing_With_Javascript, https://docs.rptools.info/blog/add-on-libraries/, https://wiki.rptools.info/index.php/MapTool_Preferences
RPTools documentation describes JavaScript macro support since MapTool 1.10 and distinguishes the GraalVM JavaScript macro environment from JavaScript running in HTML frames and overlays. Add-on libraries package reusable macro functionality. MapTool preferences document an Enable External Macro Access setting that enables functions accessing local files and HTTP services; this setting is off by default and the documentation warns of security risks.
**Project implication:** treat MapTool integration as an opt-in, user-installed macro/add-on workflow, not as a trusted always-on remote API. Any HTTP bridge must be explicitly enabled by the GM and minimize data and permissions.

## 7. Preliminary integration assessment
| Platform | Documented extension surface | Preliminary approach | Main constraint |
|---|---|---|---|
| Foundry VTT | Public client API, modules, systems, scripts | In-platform module | Version compatibility and role/document permissions; no generic remote API established by this research |
| Owlbear Rodeo | TypeScript extension SDK, room/scene/player APIs | Extension panel plus compact metadata | SDK permissions and metadata size/lifecycle constraints |
| MapTool | JavaScript macros and add-on libraries | User-installed macro/add-on with optional HTTP bridge | External access is disabled by default and carries security risk |
| Reference platform | Research pending | Not selected | Publicly documented capabilities not yet verified |

These are preliminary findings, not final integration approvals. Each adapter requires a version-specific capability matrix and a working proof of concept.