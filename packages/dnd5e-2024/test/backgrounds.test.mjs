import test from "node:test";
import assert from "node:assert/strict";
import { DND5E_2024_BACKGROUNDS, validateDnd5e2024BackgroundSelection } from "../dist/index.js";

const baseAbilityScores = {
  strength: 10, dexterity: 10, constitution: 10,
  intelligence: 10, wisdom: 10, charisma: 10,
};

test("publishes all four SRD 5.2.1 backgrounds with their origin feats", () => {
  assert.equal(DND5E_2024_BACKGROUNDS.length, 4);
  assert.equal(DND5E_2024_BACKGROUNDS.find((item) => item.id === "background-acolyte").originFeat, "Magic Initiate (Cleric)");
  assert.equal(DND5E_2024_BACKGROUNDS.find((item) => item.id === "background-criminal").originFeat, "Alert");
  assert.equal(DND5E_2024_BACKGROUNDS.find((item) => item.id === "background-sage").originFeat, "Magic Initiate (Wizard)");
  assert.equal(DND5E_2024_BACKGROUNDS.find((item) => item.id === "background-soldier").originFeat, "Savage Attacker");
});

test("accepts +2/+1 increases on eligible Acolyte abilities", () => {
  const result = validateDnd5e2024BackgroundSelection({
    backgroundId: "background-acolyte",
    baseAbilityScores,
    increases: { wisdom: 2, charisma: 1 },
  });
  assert.equal(result.valid, true);
  assert.equal(result.grantedOriginFeat, "Magic Initiate (Cleric)");
});

test("accepts +1 to all three eligible Sage abilities", () => {
  const result = validateDnd5e2024BackgroundSelection({
    backgroundId: "background-sage",
    baseAbilityScores,
    increases: { constitution: 1, intelligence: 1, wisdom: 1 },
  });
  assert.equal(result.valid, true);
});

test("rejects an increase to an ability not listed by the background", () => {
  const result = validateDnd5e2024BackgroundSelection({
    backgroundId: "background-acolyte",
    baseAbilityScores,
    increases: { strength: 2, wisdom: 1 },
  });
  assert.equal(result.valid, false);
});

test("rejects invalid increase patterns and scores above 20", () => {
  const invalidPattern = validateDnd5e2024BackgroundSelection({
    backgroundId: "background-soldier",
    baseAbilityScores,
    increases: { strength: 1, dexterity: 1 },
  });
  assert.equal(invalidPattern.valid, false);
  const overTwenty = validateDnd5e2024BackgroundSelection({
    backgroundId: "background-sage",
    baseAbilityScores: { ...baseAbilityScores, wisdom: 20 },
    increases: { wisdom: 1, intelligence: 2 },
  });
  assert.equal(overTwenty.valid, false);
});

test("rejects unknown backgrounds", () => {
  const result = validateDnd5e2024BackgroundSelection({
    backgroundId: "background-unknown",
    baseAbilityScores,
    increases: { wisdom: 2, charisma: 1 },
  });
  assert.equal(result.valid, false);
  assert.equal(result.grantedOriginFeat, undefined);
});
