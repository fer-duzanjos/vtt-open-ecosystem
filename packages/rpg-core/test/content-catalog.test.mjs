import test from "node:test";
import assert from "node:assert/strict";
import { resolveContentCatalog } from "../dist/index.js";

const catalog = {
  sources: [
    { id: "srd-2014", name: "Open rules reference 2014", distribution: "open", rulesetIds: ["dnd5e-2014"] },
    { id: "supplement-a", name: "Campaign supplement", distribution: "licensed", rulesetIds: ["dnd5e-2014"] },
    { id: "srd-2024", name: "Open rules reference 2024", distribution: "open", rulesetIds: ["dnd5e-2024"] },
  ],
  entries: [
    { id: "cleric", name: "Cleric", type: "class", rulesetId: "dnd5e-2014", sourceId: "srd-2014", implementation: "implemented" },
    { id: "grave-domain", name: "Grave Domain", type: "subclass", rulesetId: "dnd5e-2014", sourceId: "supplement-a", implementation: "metadata-only", prerequisites: { classLevel: { className: "cleric", minimumLevel: 1 } } },
    { id: "2024-option", name: "2024 option", type: "feat", rulesetId: "dnd5e-2024", sourceId: "srd-2024", implementation: "implemented" },
    { id: "high-level", name: "High-level option", type: "feature", rulesetId: "dnd5e-2014", sourceId: "srd-2014", implementation: "implemented", prerequisites: { minimumCharacterLevel: 5 } },
  ],
};

const character = {
  characterLevel: 4,
  classLevels: { cleric: 4 },
  abilityScores: { wisdom: 18 },
};

test("separates entries from different rules editions", () => {
  const result = resolveContentCatalog({
    catalog, rulesetId: "dnd5e-2014", enabledSourceIds: ["srd-2014", "supplement-a"], character,
  });
  assert.equal(result.find((item) => item.entry.id === "2024-option").availability, "wrong-ruleset");
});

test("respects campaign source enablement", () => {
  const result = resolveContentCatalog({
    catalog, rulesetId: "dnd5e-2014", enabledSourceIds: ["srd-2014"], character,
  });
  assert.equal(result.find((item) => item.entry.id === "grave-domain").availability, "source-disabled");
});

test("distinguishes catalogued content from implemented rules", () => {
  const result = resolveContentCatalog({
    catalog, rulesetId: "dnd5e-2014", enabledSourceIds: ["srd-2014", "supplement-a"], character,
  });
  assert.equal(result.find((item) => item.entry.id === "grave-domain").availability, "metadata-only");
  assert.equal(result.find((item) => item.entry.id === "cleric").availability, "available");
});

test("explains unmet character prerequisites", () => {
  const result = resolveContentCatalog({
    catalog, rulesetId: "dnd5e-2014", enabledSourceIds: ["srd-2014"], character,
  });
  const highLevel = result.find((item) => item.entry.id === "high-level");
  assert.equal(highLevel.availability, "prerequisite-unmet");
  assert.match(highLevel.reason, /character level 5/);
});

test("rejects duplicate entries and invalid source references", () => {
  assert.throws(() => resolveContentCatalog({
    catalog: { ...catalog, entries: [...catalog.entries, catalog.entries[0]] },
    rulesetId: "dnd5e-2014", enabledSourceIds: ["srd-2014"], character,
  }), /unique ids/);
  assert.throws(() => resolveContentCatalog({
    catalog: { ...catalog, entries: [{ ...catalog.entries[0], sourceId: "missing" }] },
    rulesetId: "dnd5e-2014", enabledSourceIds: ["srd-2014"], character,
  }), /known source/);
});
