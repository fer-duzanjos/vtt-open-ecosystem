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