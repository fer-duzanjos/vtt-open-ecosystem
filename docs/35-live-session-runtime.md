# Live Session Runtime

**Status:** Pure domain runtime implemented. No live-session UI, persistence, collaboration or notifications are implemented.

The runtime tracks a GM-controlled session position, completed/skipped outline nodes, revealed nodes, discovered clues and an append-only event history. Every mutation uses an expected revision to reject stale updates. Session start and resolution are explicit GM actions.

Only nodes marked `reveal-controlled` can be revealed by this runtime. GM-only nodes remain hidden; revealing them requires a deliberate future content-edit/reclassification workflow rather than an accidental reveal action. Discovering a reveal-controlled clue records discovery and reveals it to the player projection.

Navigation is intentionally permissive: the GM may jump to an alternate scene or skip optional material. The runtime does not enforce linear order, infer consequences, or resolve story canon. Player projection delegates to the source-aware visibility filter and never exposes GM-only event history or source provenance.
