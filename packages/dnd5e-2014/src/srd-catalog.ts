type ContentSource = {
  readonly id: string;
  readonly name: string;
  readonly distribution: "open" | "licensed" | "third-party" | "homebrew" | "unknown";
  readonly rulesetIds: readonly string[];
};
type CatalogEntry = {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly rulesetId: string;
  readonly sourceId: string;
  readonly implementation: "implemented" | "metadata-only" | "planned";
};

export const DND5E_2014_SRD_SOURCE: ContentSource = {
  id: "dnd5e-2014-srd-5-1",
  name: "System Reference Document 5.1",
  distribution: "open",
  rulesetIds: ["dnd5e-2014"],
};

const entry = (id: string, name: string, type: string): CatalogEntry => ({
  id,
  name,
  type,
  rulesetId: "dnd5e-2014",
  sourceId: DND5E_2014_SRD_SOURCE.id,
  implementation: "metadata-only",
});

/** Names and source provenance only; these records do not claim complete mechanical support. */
export const DND5E_2014_SRD_CATALOG_ENTRIES: readonly CatalogEntry[] = [
  ...[
    "Barbarian", "Bard", "Cleric", "Druid", "Fighter", "Monk",
    "Paladin", "Ranger", "Rogue", "Sorcerer", "Warlock", "Wizard",
  ].map((name) => entry(`class-${name.toLowerCase()}`, name, "class")),
  ...[
    ["Barbarian", "Path of the Berserker"],
    ["Bard", "College of Lore"],
    ["Cleric", "Life Domain"],
    ["Druid", "Circle of the Land"],
    ["Fighter", "Champion"],
    ["Monk", "Way of the Open Hand"],
    ["Paladin", "Oath of Devotion"],
    ["Ranger", "Hunter"],
    ["Rogue", "Thief"],
    ["Sorcerer", "Draconic Bloodline"],
    ["Warlock", "The Fiend"],
    ["Wizard", "School of Evocation"],
  ].map(([className, name]) => entry(
    `subclass-${className.toLowerCase()}-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
    name,
    "subclass",
  )),
  ...[
    "Dwarf", "Hill Dwarf", "Elf", "High Elf", "Halfling", "Lightfoot Halfling",
    "Human", "Dragonborn", "Gnome", "Rock Gnome", "Half-Elf", "Half-Orc", "Tiefling",
  ].map((name) => entry(
    `species-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
    name,
    name.includes("Dwarf") || name.includes("Elf") || name.includes("Halfling") || name.includes("Gnome")
      ? "species-variant"
      : "species",
  )),
  entry("background-acolyte", "Acolyte", "background"),
  entry("feat-grappler", "Grappler", "feat"),
];

export const DND5E_2014_SRD_CATALOG = {
  sources: [DND5E_2014_SRD_SOURCE],
  entries: DND5E_2014_SRD_CATALOG_ENTRIES,
} as const;
