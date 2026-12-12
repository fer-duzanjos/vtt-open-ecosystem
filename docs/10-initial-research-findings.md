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