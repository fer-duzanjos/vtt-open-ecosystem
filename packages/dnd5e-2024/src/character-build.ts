import { DND5E_2024_SRD_CATALOG_ENTRIES } from "./srd-catalog.js";

export interface Dnd5e2024CharacterBuild {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly classId: string;
  readonly subclassId?: string;
  readonly speciesId: string;
  readonly backgroundId: string;
}

export type CharacterBuildIssueCode =
  | "invalid-identity"
  | "invalid-level"
  | "unknown-option"
  | "wrong-option-type"
  | "subclass-class-mismatch"
  | "subclass-level-too-low"
  | "subclass-required"
  | "metadata-only";

export interface CharacterBuildIssue {
  readonly code: CharacterBuildIssueCode;
  readonly field: keyof Dnd5e2024CharacterBuild;
  readonly message: string;
}

export interface CharacterBuildValidation {
  readonly valid: boolean;
  readonly issues: readonly CharacterBuildIssue[];
  readonly implementationWarnings: readonly string[];
}

/**
 * Validates a single-class 2024 character's selected catalog identities.
 * This does not calculate ability scores, class features, equipment, or derived stats.
 */
export function validateDnd5e2024CharacterBuild(
  build: Dnd5e2024CharacterBuild,
): CharacterBuildValidation {
  const issues: CharacterBuildIssue[] = [];
  const warnings = new Set<string>();

  if (!build.id.trim() || !build.name.trim()) {
    issues.push({
      code: "invalid-identity",
      field: !build.id.trim() ? "id" : "name",
      message: "Character id and name are required.",
    });
  }
  if (!Number.isSafeInteger(build.level) || build.level < 1 || build.level > 20) {
    issues.push({
      code: "invalid-level",
      field: "level",
      message: "Character level must be an integer between 1 and 20.",
    });
  }

  const classEntry = findOption(build.classId, "class", "classId", issues);
  findOption(build.speciesId, "species", "speciesId", issues);
  findOption(build.backgroundId, "background", "backgroundId", issues);

  if (build.subclassId) {
    const subclass = findOption(build.subclassId, "subclass", "subclassId", issues);
    if (subclass && classEntry && subclass.parentClassId !== classEntry.id) {
      issues.push({
        code: "subclass-class-mismatch",
        field: "subclassId",
        message: "The selected subclass does not belong to the selected class.",
      });
    }
    if (Number.isSafeInteger(build.level) && build.level < 3) {
      issues.push({
        code: "subclass-level-too-low",
        field: "subclassId",
        message: "A subclass cannot be selected before class level 3 in this 2024 build flow.",
      });
    }
  } else if (Number.isSafeInteger(build.level) && build.level >= 3) {
    issues.push({
      code: "subclass-required",
      field: "subclassId",
      message: "A subclass selection is required from class level 3 in this build flow.",
    });
  }

  for (const id of [build.classId, build.subclassId, build.speciesId, build.backgroundId]) {
    if (!id) continue;
    const option = DND5E_2024_SRD_CATALOG_ENTRIES.find((entry) => entry.id === id);
    if (option?.implementation !== "implemented") {
      warnings.add("One or more selected options are metadata-only; their full rules mechanics are not implemented.");
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    implementationWarnings: [...warnings],
  };
}

function findOption(
  id: string,
  expectedType: string,
  field: keyof Dnd5e2024CharacterBuild,
  issues: CharacterBuildIssue[],
) {
  const option = DND5E_2024_SRD_CATALOG_ENTRIES.find((entry) => entry.id === id);
  if (!option) {
    issues.push({ code: "unknown-option", field, message: "The selected option is not present in the 2024 SRD catalog." });
    return undefined;
  }
  if (option.type !== expectedType) {
    issues.push({ code: "wrong-option-type", field, message: `The selected catalog entry is not a ${expectedType}.` });
    return undefined;
  }
  return option;
}
