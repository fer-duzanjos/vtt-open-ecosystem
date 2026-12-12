export type ContentDistribution = "open" | "licensed" | "third-party" | "homebrew" | "unknown";
export type ContentImplementationStatus = "implemented" | "metadata-only" | "planned";

export interface ContentSource {
  readonly id: string;
  readonly name: string;
  readonly distribution: ContentDistribution;
  readonly rulesetIds: readonly string[];
}

export interface ContentPrerequisites {
  readonly minimumCharacterLevel?: number;
  readonly classLevel?: {
    readonly className: string;
    readonly minimumLevel: number;
  };
  readonly abilityScore?: {
    readonly ability: string;
    readonly minimumScore: number;
  };
}

export interface CatalogEntry {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly rulesetId: string;
  readonly sourceId: string;
  readonly implementation: ContentImplementationStatus;
  readonly prerequisites?: ContentPrerequisites;
}

export interface ContentCatalog {
  readonly sources: readonly ContentSource[];
  readonly entries: readonly CatalogEntry[];
}

export interface ContentCatalogCharacter {
  readonly characterLevel: number;
  readonly classLevels: Readonly<Record<string, number>>;
  readonly abilityScores: Readonly<Record<string, number>>;
}

export interface ResolveContentCatalogInput {
  readonly catalog: ContentCatalog;
  readonly rulesetId: string;
  readonly enabledSourceIds: readonly string[];
  readonly character: ContentCatalogCharacter;
}

export type CatalogAvailability =
  | "available"
  | "wrong-ruleset"
  | "source-disabled"
  | "prerequisite-unmet"
  | "metadata-only"
  | "not-implemented";

export interface ResolvedCatalogEntry {
  readonly entry: CatalogEntry;
  readonly availability: CatalogAvailability;
  readonly reason?: string;
}

/** Resolves campaign-visible content without assuming that listed content is implemented or redistributable. */
export function resolveContentCatalog(
  input: ResolveContentCatalogInput,
): readonly ResolvedCatalogEntry[] {
  validateCatalog(input.catalog);
  if (!input.rulesetId.trim()) throw new RangeError("Ruleset id is required.");
  if (!Number.isSafeInteger(input.character.characterLevel) ||
      input.character.characterLevel < 1 || input.character.characterLevel > 20) {
    throw new RangeError("Character level must be an integer between 1 and 20.");
  }
  const enabledSources = new Set(input.enabledSourceIds);
  if (enabledSources.size !== input.enabledSourceIds.length) {
    throw new RangeError("Enabled source ids must be unique.");
  }
  if ([...enabledSources].some((id) => !input.catalog.sources.some((source) => source.id === id))) {
    throw new RangeError("Enabled source ids must refer to known catalog sources.");
  }
  for (const [className, level] of Object.entries(input.character.classLevels)) {
    if (!className.trim() || !Number.isSafeInteger(level) || level < 1 || level > 20) {
      throw new RangeError("Character class levels must be valid integers between 1 and 20.");
    }
  }
  for (const [ability, score] of Object.entries(input.character.abilityScores)) {
    if (!ability.trim() || !Number.isSafeInteger(score) || score < 1 || score > 30) {
      throw new RangeError("Character ability scores must be valid integers between 1 and 30.");
    }
  }

  const sources = new Map(input.catalog.sources.map((source) => [source.id, source]));
  return input.catalog.entries.map((entry): ResolvedCatalogEntry => {
    const source = sources.get(entry.sourceId)!;
    if (entry.rulesetId !== input.rulesetId) {
      return { entry, availability: "wrong-ruleset", reason: "This entry belongs to a different ruleset or edition." };
    }
    if (!enabledSources.has(entry.sourceId)) {
      return { entry, availability: "source-disabled", reason: "This content source is not enabled for the campaign." };
    }
    const prerequisiteFailure = checkPrerequisites(entry.prerequisites, input.character);
    if (prerequisiteFailure) {
      return { entry, availability: "prerequisite-unmet", reason: prerequisiteFailure };
    }
    if (entry.implementation === "metadata-only") {
      return { entry, availability: "metadata-only", reason: "This option is catalogued but its rules are not implemented yet." };
    }
    if (entry.implementation === "planned") {
      return { entry, availability: "not-implemented", reason: "This option is planned but is not available yet." };
    }
    // Distribution metadata does not grant permission to reproduce source text.
    return { entry, availability: "available" };
  });
}

function checkPrerequisites(
  prerequisites: ContentPrerequisites | undefined,
  character: ContentCatalogCharacter,
): string | undefined {
  if (!prerequisites) return undefined;
  if (prerequisites.minimumCharacterLevel !== undefined &&
      character.characterLevel < prerequisites.minimumCharacterLevel) {
    return `Requires character level ${prerequisites.minimumCharacterLevel}.`;
  }
  if (prerequisites.classLevel &&
      (character.classLevels[prerequisites.classLevel.className] ?? 0) < prerequisites.classLevel.minimumLevel) {
    return `Requires ${prerequisites.classLevel.className} level ${prerequisites.classLevel.minimumLevel}.`;
  }
  if (prerequisites.abilityScore &&
      (character.abilityScores[prerequisites.abilityScore.ability] ?? 0) < prerequisites.abilityScore.minimumScore) {
    return `Requires ${prerequisites.abilityScore.ability} ${prerequisites.abilityScore.minimumScore} or higher.`;
  }
  return undefined;
}

function validateCatalog(catalog: ContentCatalog): void {
  if (!catalog || !Array.isArray(catalog.sources) || !Array.isArray(catalog.entries)) {
    throw new RangeError("Content catalog requires source and entry arrays.");
  }
  const sources = new Map<string, ContentSource>();
  for (const source of catalog.sources) {
    if (!source.id.trim() || !source.name.trim() || sources.has(source.id) ||
        !Array.isArray(source.rulesetIds) || source.rulesetIds.length === 0 ||
        new Set(source.rulesetIds).size !== source.rulesetIds.length ||
        source.rulesetIds.some((id: string) => typeof id !== "string" || !id.trim()) ||
        !["open", "licensed", "third-party", "homebrew", "unknown"].includes(source.distribution)) {
      throw new RangeError("Content sources require unique ids, names, and supported ruleset ids.");
    }
    sources.set(source.id, source);
  }
  const entries = new Set<string>();
  for (const entry of catalog.entries) {
    if (!entry.id.trim() || !entry.name.trim() || !entry.type.trim() ||
        entries.has(entry.id) || !sources.has(entry.sourceId) ||
        !["implemented", "metadata-only", "planned"].includes(entry.implementation) ||
        typeof entry.rulesetId !== "string" || !entry.rulesetId.trim()) {
      throw new RangeError("Catalog entries require unique ids, names, types, and a known source.");
    }
    const source = sources.get(entry.sourceId)!;
    if (!source.rulesetIds.includes(entry.rulesetId)) {
      throw new RangeError("Entry ruleset must be supported by its declared source.");
    }
    validatePrerequisites(entry.prerequisites);
    entries.add(entry.id);
  }
}

function validatePrerequisites(prerequisites: ContentPrerequisites | undefined): void {
  if (!prerequisites) return;
  const values = [
    prerequisites.minimumCharacterLevel,
    prerequisites.classLevel?.minimumLevel,
    prerequisites.abilityScore?.minimumScore,
  ];
  if (values.some((value) => value !== undefined && !Number.isSafeInteger(value)) ||
      (prerequisites.minimumCharacterLevel !== undefined &&
       (prerequisites.minimumCharacterLevel < 1 || prerequisites.minimumCharacterLevel > 20)) ||
      (prerequisites.classLevel &&
       (!prerequisites.classLevel.className.trim() ||
        prerequisites.classLevel.minimumLevel < 1 || prerequisites.classLevel.minimumLevel > 20)) ||
      (prerequisites.abilityScore &&
       (!prerequisites.abilityScore.ability.trim() ||
        prerequisites.abilityScore.minimumScore < 1 || prerequisites.abilityScore.minimumScore > 30))) {
    throw new RangeError("Catalog prerequisites contain an invalid level or ability score.");
  }
}
