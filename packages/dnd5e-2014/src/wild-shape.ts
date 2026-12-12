export interface WildShapeLimits {
  readonly maximumChallengeRating: number;
  readonly canFly: boolean;
  readonly canSwim: boolean;
  readonly maximumDurationHours: number;
  readonly usesPerRest: 2;
}

export interface BeastFormCandidate {
  readonly challengeRating: number;
  readonly hasFlyingSpeed: boolean;
  readonly hasSwimmingSpeed: boolean;
}

export function getWildShapeLimits(druidLevel: number): WildShapeLimits {
  if (!Number.isSafeInteger(druidLevel) || druidLevel < 2 || druidLevel > 20) {
    throw new RangeError("Wild Shape requires a druid level between 2 and 20.");
  }
  const maximumChallengeRating = druidLevel >= 8 ? 1 : druidLevel >= 4 ? 0.5 : 0.25;
  return {
    maximumChallengeRating,
    canFly: druidLevel >= 8,
    canSwim: druidLevel >= 4,
    maximumDurationHours: Math.floor(druidLevel / 2),
    usesPerRest: 2,
  };
}

export function canUseWildShapeForm(druidLevel: number, beast: BeastFormCandidate): boolean {
  const limits = getWildShapeLimits(druidLevel);
  if (!Number.isFinite(beast.challengeRating) || beast.challengeRating < 0) {
    throw new RangeError("Beast challenge rating must be non-negative.");
  }
  return beast.challengeRating <= limits.maximumChallengeRating &&
    (limits.canFly || !beast.hasFlyingSpeed) &&
    (limits.canSwim || !beast.hasSwimmingSpeed);
}

export interface WildShapeHitPointState {
  readonly originalHitPoints: number;
  readonly beastCurrentHitPoints: number;
  readonly beastMaximumHitPoints: number;
  readonly active: boolean;
}

export interface WildShapeDamageResult {
  readonly state: WildShapeHitPointState;
  readonly damageToBeast: number;
  readonly excessDamage: number;
  readonly reverted: boolean;
  readonly unconscious: boolean;
}

export function applyWildShapeDamage(
  state: WildShapeHitPointState,
  damage: number,
): WildShapeDamageResult {
  validateWildShapeHitPoints(state);
  if (!Number.isSafeInteger(damage) || damage < 0) {
    throw new RangeError("Damage must be a non-negative integer.");
  }
  if (!state.active) throw new RangeError("Wild Shape is not active.");
  const damageToBeast = Math.min(state.beastCurrentHitPoints, damage);
  const beastCurrentHitPoints = state.beastCurrentHitPoints - damageToBeast;
  const excessDamage = damage - damageToBeast;
  const reverted = beastCurrentHitPoints === 0;
  const originalHitPoints = reverted
    ? state.originalHitPoints - excessDamage
    : state.originalHitPoints;
  const nextState: WildShapeHitPointState = {
    ...state,
    originalHitPoints,
    beastCurrentHitPoints,
    active: !reverted,
  };
  return {
    state: nextState,
    damageToBeast,
    excessDamage,
    reverted,
    unconscious: reverted && originalHitPoints <= 0,
  };
}

export function revertWildShape(state: WildShapeHitPointState): WildShapeHitPointState {
  validateWildShapeHitPoints(state);
  if (!state.active) throw new RangeError("Wild Shape is not active.");
  return { ...state, active: false };
}

function validateWildShapeHitPoints(state: WildShapeHitPointState): void {
  if (!Number.isSafeInteger(state.originalHitPoints)) {
    throw new RangeError("Original hit points must be an integer.");
  }
  if (!Number.isSafeInteger(state.beastMaximumHitPoints) || state.beastMaximumHitPoints < 1) {
    throw new RangeError("Beast maximum hit points must be a positive integer.");
  }
  if (!Number.isSafeInteger(state.beastCurrentHitPoints) ||
      state.beastCurrentHitPoints < 0 || state.beastCurrentHitPoints > state.beastMaximumHitPoints) {
    throw new RangeError("Beast current hit points must be between zero and beast maximum hit points.");
  }
  if (state.active && state.beastCurrentHitPoints === 0) {
    throw new RangeError("An active Wild Shape form must have at least 1 hit point.");
  }
}
