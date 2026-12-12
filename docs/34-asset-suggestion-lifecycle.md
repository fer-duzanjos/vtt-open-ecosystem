# Asset Suggestion Lifecycle

**Status:** Pure domain validation and review-state transitions implemented. File storage, generation, publishing and UI are not implemented.

An `AssetSuggestion` links a proposed illustration, portrait, tactical map, handout, token or ambience asset to preparation nodes and source passages. References must belong to the same preparation.

Tactical map suggestions require a spatial brief. The domain stores the GM's stated constraints but does not invent room geometry, scale, entrances, walls or token positions.

Review status is separate from visibility:
- `suggested`: awaiting GM review;
- `approved`: approved for production/use, not published;
- `skipped` / `rejected`: not proceeding;
- `in-progress` / `ready`: production workflow markers.

Approval never changes visibility and never creates a player-visible asset. A future asset record, storage workflow and explicit reveal/publish action are separate capabilities. The pure domain package does not generate images or persist files.
