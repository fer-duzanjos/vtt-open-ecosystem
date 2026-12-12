# Integration Strategy

## Objective
Allow companion tools to exchange data with external VTT platforms without coupling the RPG Core Engine to a single provider.

## Principles
Use only documented, authorized mechanisms permitted by the relevant platform terms.

Preferred mechanisms:
1. Public APIs
2. Official SDKs
3. Documented extension or module systems
4. Authorized community scripts or character sheets
5. User-controlled JSON or other documented import/export
6. Manual synchronization initiated by the user

## Adapter architecture
Each platform integration belongs in its own adapter package. An adapter translates external data and operations into stable internal contracts. It must not duplicate rules logic.

Illustrative contract:

    interface VttAdapter {
      readonly id: string;
      importCharacter(input: unknown): Promise<ImportResult>;
      exportCharacter(character: Character): Promise<ExportResult>;
      getCapabilities(): AdapterCapabilities;
    }

Final contracts must be designed after platform research.

## Data exchange
Validate imported data. Preserve unknown fields when safe and useful. Report unsupported fields rather than silently discarding them. Make synchronization direction and conflict behavior explicit. Keep an audit trail for user-visible changes. Do not transmit campaign data without user authorization.

## Security and privacy
Request minimum permissions, keep credentials out of source control and client bundles, respect rate limits and platform policies, provide user control over connection/disconnection, and never bypass authentication or technical restrictions.

## Capability matrix
For each adapter, document authentication, read/write capabilities, supported entities, rate limits, formats, permissions, tested versions, and known limitations.

## Fallback
If no supported API or extension mechanism exists, prefer portable file exchange or user-controlled manual sync. If neither is permitted or practical, do not implement the integration.

## Acceptance criteria
Document data flow, justify permission scope, test error behavior, and ensure the adapter can be disabled without breaking the shared rules engine.
## Platform-specific integration posture
- **Foundry VTT:** prefer a module using documented Public API methods. Enforce platform role and document permissions; do not depend on Private API or assume a generic remote API exists.
- **Owlbear Rodeo:** prefer a TypeScript extension. Use room/scene/player APIs only within documented permissions. Keep room metadata small; the documented room metadata limit is under 16 KB.
- **MapTool:** consider a user-installed macro or add-on library. Any HTTP bridge must be explicitly enabled by the GM, treated as a security-sensitive opt-in, and restricted to the minimum required data.
- **Reference platform:** no adapter design until public documentation and authorized mechanisms have been verified.

## Adapter capability contract
Every adapter should report capabilities rather than pretending all platforms support the same operations. Suggested capability flags include characterRead, characterWrite, sceneRead, sceneWrite, combatRead, combatWrite, metadataRead, metadataWrite, and externalServiceCommunication. A capability is enabled only when the platform's current official documentation and a working test support it.

## Contract reference
The normative adapter boundary is defined in [Adapter Capability Contract](11-adapter-capability-contract.md). Platform adapters must report granular resource operations and scopes, rather than broad unsupported assumptions. The initial integration prototype is read-only and must not introduce account linking, external backend synchronization, or character/campaign writes until the extension lifecycle and permission behavior have been tested.
