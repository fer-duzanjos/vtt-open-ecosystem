export type TokenCondition =
  | "blinded" | "charmed" | "deafened" | "frightened" | "grappled"
  | "incapacitated" | "invisible" | "paralyzed" | "petrified" | "poisoned"
  | "prone" | "restrained" | "stunned" | "unconscious" | "dead";

export interface CharacterTokenMechanicalState {
  readonly hitPoints: { readonly current: number; readonly maximum: number; readonly temporary: number };
  readonly conditions: readonly TokenCondition[];
  readonly activeFormAppearanceId?: string;
}

export interface TokenMechanicalProjection {
  readonly hpBar: { readonly current: number; readonly maximum: number; readonly temporary: number };
  readonly statusMarkers: readonly TokenCondition[];
  readonly appearanceId?: string;
  readonly isUnconscious: boolean;
  readonly isDead: boolean;
}

export interface TokenLocalDisplayPreferences {
  readonly showHpBar: boolean;
  readonly visibleConditions: readonly TokenCondition[];
  readonly showNameplate: boolean;
  readonly showToken: boolean;
}

/** Projects canonical character mechanics onto a token without mutating either record. */
export function projectCharacterStateToToken(state: CharacterTokenMechanicalState): TokenMechanicalProjection {
  validateMechanicalState(state);
  const conditions = [...new Set(state.conditions)];
  const isDead = conditions.includes("dead");
  const isUnconscious = isDead || conditions.includes("unconscious") || state.hitPoints.current <= 0;
  const statusMarkers: TokenCondition[] = isDead
    ? [...conditions.filter((condition) => condition !== "unconscious" && condition !== "dead"), "dead"]
    : isUnconscious
      ? [...conditions.filter((condition) => condition !== "unconscious"), "unconscious"]
      : conditions;
  return {
    hpBar: { ...state.hitPoints },
    statusMarkers,
    ...(state.activeFormAppearanceId === undefined ? {} : { appearanceId: state.activeFormAppearanceId }),
    isUnconscious,
    isDead,
  };
}

/** Applies viewer-local preferences; never changes shared mechanics or token projection. */
export function applyTokenLocalDisplayPreferences(
  projection: TokenMechanicalProjection,
  preferences: TokenLocalDisplayPreferences,
): TokenMechanicalProjection & { readonly display: {
  readonly showHpBar: boolean;
  readonly visibleStatusMarkers: readonly TokenCondition[];
  readonly showNameplate: boolean;
  readonly showToken: boolean;
} } {
  const visible = new Set(preferences.visibleConditions);
  return {
    ...projection,
    display: {
      showHpBar: preferences.showHpBar,
      visibleStatusMarkers: projection.statusMarkers.filter((condition) => visible.has(condition)),
      showNameplate: preferences.showNameplate,
      showToken: preferences.showToken,
    },
  };
}

function validateMechanicalState(state: CharacterTokenMechanicalState): void {
  const hp = state?.hitPoints;
  if (!hp || !Number.isSafeInteger(hp.current) || !Number.isSafeInteger(hp.maximum) ||
      !Number.isSafeInteger(hp.temporary) || hp.maximum < 1 || hp.temporary < 0 ||
      hp.current < 0 || hp.current > hp.maximum) {
    throw new RangeError("Token projection requires valid current, maximum, and temporary hit points.");
  }
  const allowed = new Set<TokenCondition>([
    "blinded", "charmed", "deafened", "frightened", "grappled", "incapacitated",
    "invisible", "paralyzed", "petrified", "poisoned", "prone", "restrained",
    "stunned", "unconscious", "dead",
  ]);
  if (!Array.isArray(state.conditions) || state.conditions.some((condition) => !allowed.has(condition))) {
    throw new RangeError("Token projection contains an unsupported condition.");
  }
  if (state.activeFormAppearanceId !== undefined &&
      (typeof state.activeFormAppearanceId !== "string" || !state.activeFormAppearanceId.trim())) {
    throw new RangeError("Token appearance id must be a non-empty string.");
  }
}
