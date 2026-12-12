export type CharacterStateKind = "form" | "mode";

export interface CharacterStateProfile<TStats extends object> {
  readonly id: string;
  readonly name: string;
  readonly kind: CharacterStateKind;
  readonly sourceFeatureId: string;
  readonly statOverrides: Partial<TStats>;
  readonly tokenAppearanceId?: string;
  readonly duration?: {
    readonly unit: "rounds" | "minutes" | "hours" | "until-ended";
    readonly value?: number;
  };
}

export interface ActiveCharacterState<TStats extends object> {
  readonly profileId: string;
  readonly kind: CharacterStateKind;
  readonly activatedAt: number;
  readonly expiresAt?: number;
  readonly statOverrides: Partial<TStats>;
  readonly tokenAppearanceId?: string;
}

export interface CharacterStateCollection<TStats extends object> {
  readonly characterId: string;
  readonly baseStats: TStats;
  readonly profiles: readonly CharacterStateProfile<TStats>[];
  readonly activeStates: readonly ActiveCharacterState<TStats>[];
  readonly revision: number;
}

export function createCharacterStateCollection<TStats extends object>(
  characterId: string,
  baseStats: TStats,
  profiles: readonly CharacterStateProfile<TStats>[],
): CharacterStateCollection<TStats> {
  if (!characterId.trim()) throw new RangeError("Character id is required.");
  const ids = new Set<string>();
  for (const profile of profiles) {
    validateProfile(profile);
    if (ids.has(profile.id)) throw new RangeError("Character state profile ids must be unique.");
    ids.add(profile.id);
  }
  return { characterId, baseStats: { ...baseStats }, profiles: [...profiles], activeStates: [], revision: 1 };
}

export function activateCharacterState<TStats extends object>(
  collection: CharacterStateCollection<TStats>,
  profileId: string,
  activatedAt: number,
  expectedRevision: number,
): CharacterStateCollection<TStats> {
  assertRevision(collection, expectedRevision);
  if (!Number.isFinite(activatedAt) || activatedAt < 0) {
    throw new RangeError("Activation timestamp must be non-negative.");
  }
  const profile = collection.profiles.find((item) => item.id === profileId);
  if (!profile) throw new RangeError("Character state profile was not found.");
  if (collection.activeStates.some((state) => state.profileId === profileId)) {
    throw new RangeError("Character state profile is already active.");
  }
  const activeStates = profile.kind === "form"
    ? collection.activeStates.filter((state) => state.kind !== "form")
    : collection.activeStates;
  const expiresAt = profile.duration?.unit === "until-ended" || !profile.duration?.value
    ? undefined
    : activatedAt + profile.duration.value * durationMultiplier(profile.duration.unit);
  const nextState: ActiveCharacterState<TStats> = {
    profileId: profile.id,
    kind: profile.kind,
    activatedAt,
    ...(expiresAt === undefined ? {} : { expiresAt }),
    statOverrides: { ...profile.statOverrides },
    ...(profile.tokenAppearanceId === undefined ? {} : { tokenAppearanceId: profile.tokenAppearanceId }),
  };
  return { ...collection, activeStates: [...activeStates, nextState], revision: collection.revision + 1 };
}

export function deactivateCharacterState<TStats extends object>(
  collection: CharacterStateCollection<TStats>,
  profileId: string,
  expectedRevision: number,
): CharacterStateCollection<TStats> {
  assertRevision(collection, expectedRevision);
  if (!collection.activeStates.some((state) => state.profileId === profileId)) {
    throw new RangeError("Character state profile is not active.");
  }
  return {
    ...collection,
    activeStates: collection.activeStates.filter((state) => state.profileId !== profileId),
    revision: collection.revision + 1,
  };
}

export function getCharacterStateView<TStats extends object>(
  collection: CharacterStateCollection<TStats>,
): { readonly stats: TStats; readonly activeProfileIds: readonly string[]; readonly tokenAppearanceIds: readonly string[] } {
  const stats = { ...collection.baseStats } as Record<string, unknown>;
  const appliedOverrides = new Map<string, unknown>();
  for (const state of collection.activeStates) {
    for (const [key, value] of Object.entries(state.statOverrides)) {
      if (appliedOverrides.has(key) && !Object.is(appliedOverrides.get(key), value)) {
        throw new RangeError(`Conflicting active character states modify "${key}".`);
      }
      appliedOverrides.set(key, value);
      stats[key] = value;
    }
  }
  return {
    stats: stats as TStats,
    activeProfileIds: collection.activeStates.map((state) => state.profileId),
    tokenAppearanceIds: collection.activeStates.flatMap((state) =>
      state.tokenAppearanceId === undefined ? [] : [state.tokenAppearanceId]),
  };
}

function validateProfile<TStats extends object>(profile: CharacterStateProfile<TStats>): void {
  if (typeof profile.id !== "string" || typeof profile.name !== "string" ||
      typeof profile.sourceFeatureId !== "string" ||
      !profile.id.trim() || !profile.name.trim() || !profile.sourceFeatureId.trim()) {
    throw new RangeError("Character state profile requires id, name, and source feature.");
  }
  if (profile.kind !== "form" && profile.kind !== "mode") {
    throw new RangeError("Character state kind is invalid.");
  }
  if (!profile.statOverrides || typeof profile.statOverrides !== "object" ||
      Array.isArray(profile.statOverrides)) {
    throw new RangeError("Character state stat overrides must be a plain object.");
  }
  const prototype = Object.getPrototypeOf(profile.statOverrides);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new RangeError("Character state stat overrides must not inherit properties.");
  }
  const forbiddenKeys = new Set(["__proto__", "prototype", "constructor"]);
  for (const [key, value] of Object.entries(profile.statOverrides)) {
    if (!key.trim() || forbiddenKeys.has(key)) {
      throw new RangeError("Character state contains a forbidden stat key.");
    }
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new RangeError("Character state stat overrides must contain finite numeric values.");
    }
  }
  if (profile.duration) {
    if (profile.duration.unit !== "until-ended" &&
        (!Number.isFinite(profile.duration.value) || (profile.duration.value ?? 0) <= 0)) {
      throw new RangeError("Timed character states require a positive duration.");
    }
  }
}

function durationMultiplier(unit: "rounds" | "minutes" | "hours" | "until-ended"): number {
  switch (unit) {
    case "rounds": return 6;
    case "minutes": return 60;
    case "hours": return 3600;
    case "until-ended": return 0;
  }
}

function assertRevision<TStats extends object>(
  collection: CharacterStateCollection<TStats>,
  expectedRevision: number,
): void {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== collection.revision) {
    throw new RangeError("Character state revision conflict.");
  }
}
