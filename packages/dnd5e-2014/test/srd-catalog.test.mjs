import test from "node:test";
import assert from "node:assert/strict";
import {
  DND5E_2014_SRD_SOURCE,
  DND5E_2014_SRD_CATALOG_ENTRIES,
  DND5E_2014_SRD_CATALOG,
} from "../dist/index.js";

test("publishes the 2014 SRD as a distinct, attributed source identity", () => {
  assert.equal(DND5E_2014_SRD_SOURCE.id, "dnd5e-2014-srd-5-1");
  assert.deepEqual(DND5E_2014_SRD_SOURCE.rulesetIds, ["dnd5e-2014"]);
  assert.equal(DND5E_2014_SRD_SOURCE.distribution, "open");
});

test("includes the twelve SRD 5.1 core classes and their SRD subclasses", () => {
  const classes = DND5E_2014_SRD_CATALOG_ENTRIES.filter((item) => item.type === "class");
  const subclasses = DND5E_2014_SRD_CATALOG_ENTRIES.filter((item) => item.type === "subclass");
  assert.equal(classes.length, 12);
  assert.equal(subclasses.length, 12);
  assert.ok(subclasses.some((item) => item.name === "Life Domain"));
  assert.ok(!subclasses.some((item) => item.name === "Grave Domain"));
});

test("includes the limited SRD 5.1 character origin and feat entries", () => {
  assert.ok(DND5E_2014_SRD_CATALOG.entries.some((item) => item.name === "Acolyte" && item.type === "background"));
  assert.ok(DND5E_2014_SRD_CATALOG.entries.some((item) => item.name === "Grappler" && item.type === "feat"));
});

test("does not imply complete mechanics are implemented by cataloguing names", () => {
  assert.ok(DND5E_2014_SRD_CATALOG_ENTRIES.every((item) => item.implementation === "metadata-only"));
});
