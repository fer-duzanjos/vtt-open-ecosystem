export { rollDice } from "./dice.js";
export type { DiceRoll } from "./dice.js";
export { startCombat, advanceCombatTurn, setCombatantTurnEligibility } from "./combat-turns.js";
export type { CombatantTurnEntry, CombatTurnState } from "./combat-turns.js";
export {
  validatePoint,
  validateGeometry,
  createMapEffect,
  updateMapEffectGeometry,
  setMapEffectLifecycle,
} from "./map-effects.js";
export type {
  Point2D,
  EffectGeometry,
  EffectLifecycle,
  PersistentMapEffect,
} from "./map-effects.js";
export {
  createCharacterStateCollection,
  activateCharacterState,
  deactivateCharacterState,
  getCharacterStateView,
} from "./character-states.js";
export type {
  CharacterStateKind,
  CharacterStateProfile,
  ActiveCharacterState,
  CharacterStateCollection,
} from "./character-states.js";
export {
  createSceneEnvironment,
  addEnvironmentLayer,
  updateEnvironmentLayer,
  removeEnvironmentLayer,
} from "./scene-environment.js";
export type {
  EnvironmentEffectKind,
  SceneEnvironmentLayer,
  SceneEnvironmentState,
} from "./scene-environment.js";
export { createResourceState, spendResource, recoverResource, setResourceMaximum } from "./resources.js";
export type { ResourceRecovery, ResourcePool, ResourceState } from "./resources.js";

export { projectCharacterStateToToken, applyTokenLocalDisplayPreferences } from "./token-projection.js";
export type {
  TokenCondition,
  CharacterTokenMechanicalState,
  TokenMechanicalProjection,
  TokenLocalDisplayPreferences,
} from "./token-projection.js";

export { resolveContentCatalog } from "./content-catalog.js";
export type { ContentDistribution, ContentImplementationStatus, ContentSource, ContentPrerequisites, CatalogEntry, ContentCatalog, ContentCatalogCharacter, ResolveContentCatalogInput, CatalogAvailability, ResolvedCatalogEntry } from "./content-catalog.js";

export { createWorldGraph, getVisibleWorldGraph, appendWorldTimelineEvent, getWorldTimeline, endWorldRelationship } from "./world-entities.js";
export type { WorldEntityKind, WorldVisibility, WorldRelationshipStatus, WorldRelationshipKind, CharacterWorldLinkKind, WorldEntity, WorldRelationship, CharacterWorldLink, WorldGraph, WorldTimelineEvent, WorldTimelineEventKind, CreateWorldGraphInput } from "./world-entities.js";
