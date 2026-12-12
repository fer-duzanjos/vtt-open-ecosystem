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
