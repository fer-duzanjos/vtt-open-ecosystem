import test from "node:test";
import assert from "node:assert/strict";
import {
  DND5E_2024_SRD_SOURCE,
  DND5E_2024_SRD_CATALOG_ENTRIES,
  DND5E_2024_SRD_CATALOG,
} from "../dist/index.js";

test("publishes SRD 5.2.1 as a distinct 2024 rules source", () => {
  assert.equal(DND5E_2024_SRD_SOURCE.id, "dnd5e-2024-srd-5-2-1");
  assert.deepEqual(DND5E_2024_SRD_SOURCE.rulesetIds, ["dnd5e-2024"]);
  assert.equal(DND5E_2024_SRD_SOURCE.distribution, "open");
});

test("includes the twelve classes and twelve subclasses listed in SRD 5.2.1", () => {
  assert.equal(DND5E_2024_SRD_CATALOG_ENTRIES.filter((item) => item.type === "class").length, 12);
  const subclasses = DND5E_2024_SRD_CATALOG_ENTRIES.filter((item) => item.type === "subclass");
  assert.equal(subclasses.length, 12);
  assert.ok(subclasses.some((item) => item.name === "Circle of the Land"));
  assert.ok(subclasses.some((item) => item.name === "Draconic Sorcery"));
});

test("includes the four SRD backgrounds and nine SRD species", () => {
  assert.equal(DND5E_2024_SRD_CATALOG_ENTRIES.filter((item) => item.type === "background").length, 4);
  assert.equal(DND5E_2024_SRD_CATALOG_ENTRIES.filter((item) => item.type === "species").length, 9);
  assert.ok(DND5E_2024_SRD_CATALOG.entries.some((item) => item.name === "Goliath"));
  assert.ok(!DND5E_2024_SRD_CATALOG.entries.some((item) => item.name === "Half-Elf"));
  assert.ok(!DND5E_2024_SRD_CATALOG.entries.some((item) => item.name === "Half-Orc"));
});

test("keeps every seeded option metadata-only until its mechanics are implemented", () => {
  assert.ok(DND5E_2024_SRD_CATALOG_ENTRIES.every((item) => item.implementation === "metadata-only"));
});
