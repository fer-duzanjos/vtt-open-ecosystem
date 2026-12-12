import type { Dnd5eCharacter, Dnd5eClassName } from "./character.js";

export type CharacterActionCost =
  | "action"
  | "bonus-action"
  | "reaction"
  | "no-action"
  | "special";

export interface CharacterOptionDefinition {
  readonly id: string;
  readonly name: string;
  readonly actionCost: CharacterActionCost;
  readonly classRequirement?: {
    readonly className: Dnd5eClassName;
    readonly minimumLevel: number;
  };
  readonly minimumCharacterLevel?: number;
  readonly resourcePoolId?: string;
}

export interface CharacterOptionAvailabilityInput {
  readonly character: Dnd5eCharacter;
  readonly options: readonly CharacterOptionDefinition[];
  readonly acquiredOptionIds: readonly string[];
  readonly availableResourcePools?: Readonly<Record<string, number>>;
  readonly unavailableOptionIds?: readonly string[];
}

export type CharacterOptionStatus = "available" | "resource-depleted" | "temporarily-unavailable" | "not-unlocked";

export interface ResolvedCharacterOption {
  readonly id: string;
  readonly name: string;
  readonly actionCost: CharacterActionCost;
  readonly status: CharacterOptionStatus;
  readonly reason?: string;
}

export interface CharacterOptionAvailability {
  readonly options: readonly ResolvedCharacterOption[];
  /** Only currently usable options belong in turn suggestions. */
  readonly availableNow: readonly ResolvedCharacterOption[];
  /** Empty categories should be omitted by the UI. */
  readonly availableByActionCost: Partial<Record<CharacterActionCost, readonly ResolvedCharacterOption[]>>;
}

export function resolveCharacterOptions(
  input: CharacterOptionAvailabilityInput,
): CharacterOptionAvailability {
  const classLevels = new Map(input.character.classLevels.map((entry) => [entry.className, entry.level]));
  const characterLevel = input.character.classLevels.reduce((total, entry) => total + entry.level, 0);
  const acquired = new Set(input.acquiredOptionIds);
  const unavailable = new Set(input.unavailableOptionIds ?? []);
  const optionIds = new Set<string>();

  const options = input.options.map((option): ResolvedCharacterOption => {
    if (!option.id.trim() || !option.name.trim() || optionIds.has(option.id)) {
      throw new RangeError("Character option ids and names must be non-empty and ids unique.");
    }
    optionIds.add(option.id);
    if (option.minimumCharacterLevel !== undefined &&
        (!Number.isSafeInteger(option.minimumCharacterLevel) || option.minimumCharacterLevel < 1 || option.minimumCharacterLevel > 20)) {
      throw new RangeError("Minimum character level must be an integer between 1 and 20.");
    }
    if (option.classRequirement &&
        (!Number.isSafeInteger(option.classRequirement.minimumLevel) ||
         option.classRequirement.minimumLevel < 1 || option.classRequirement.minimumLevel > 20)) {
      throw new RangeError("Minimum class level must be an integer between 1 and 20.");
    }
    if (!acquired.has(option.id)) {
      return { id: option.id, name: option.name, actionCost: option.actionCost, status: "not-unlocked", reason: "This option has not been acquired by the character." };
    }
    if (option.minimumCharacterLevel !== undefined && characterLevel < option.minimumCharacterLevel) {
      return { id: option.id, name: option.name, actionCost: option.actionCost, status: "not-unlocked", reason: "The character has not reached the required character level." };
    }
    if (option.classRequirement &&
        (classLevels.get(option.classRequirement.className) ?? 0) < option.classRequirement.minimumLevel) {
      return { id: option.id, name: option.name, actionCost: option.actionCost, status: "not-unlocked", reason: "The character has not reached the required class level." };
    }
    if (unavailable.has(option.id)) {
      return { id: option.id, name: option.name, actionCost: option.actionCost, status: "temporarily-unavailable", reason: "A current character or turn condition prevents this option." };
    }
    if (option.resourcePoolId !== undefined) {
      if (!option.resourcePoolId.trim()) throw new RangeError("Resource pool id cannot be empty.");
      const remaining = input.availableResourcePools?.[option.resourcePoolId];
      if (remaining === undefined || !Number.isSafeInteger(remaining) || remaining < 0) {
        return { id: option.id, name: option.name, actionCost: option.actionCost, status: "temporarily-unavailable", reason: "The required resource pool is missing or invalid." };
      }
      if (remaining === 0) {
        return { id: option.id, name: option.name, actionCost: option.actionCost, status: "resource-depleted", reason: "The required resource has no uses remaining." };
      }
    }
    return { id: option.id, name: option.name, actionCost: option.actionCost, status: "available" };
  });

  const availableNow = options.filter((option) => option.status === "available");
  const availableByActionCost: Partial<Record<CharacterActionCost, readonly ResolvedCharacterOption[]>> = {};
  for (const cost of ["action", "bonus-action", "reaction", "no-action", "special"] as const) {
    const matching = availableNow.filter((option) => option.actionCost === cost);
    if (matching.length > 0) availableByActionCost[cost] = matching;
  }
  return { options, availableNow, availableByActionCost };
}
