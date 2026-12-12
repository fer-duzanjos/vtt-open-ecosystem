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
  readonly parentClassId?: string;
};

export const DND5E_2024_SRD_SOURCE: ContentSource = {
  id: "dnd5e-2024-srd-5-2-1",
  name: "System Reference Document 5.2.1",
  distribution: "open",
  rulesetIds: ["dnd5e-2024"],
};

const entry = (id: string, name: string, type: string, parentClassId?: string): CatalogEntry => ({
  id,
  name,
  type,
  rulesetId: "dnd5e-2024",
  sourceId: DND5E_2024_SRD_SOURCE.id,
  implementation: "metadata-only",
  ...(parentClassId ? { parentClassId } : {}),
});

/** Names and provenance only; no complete 2024 rules mechanics are implied. */
export const DND5E_2024_SRD_CATALOG_ENTRIES: readonly CatalogEntry[] = [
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
    ["Monk", "Warrior of the Open Hand"],
    ["Paladin", "Oath of Devotion"],
    ["Ranger", "Hunter"],
    ["Rogue", "Thief"],
    ["Sorcerer", "Draconic Sorcery"],
    ["Warlock", "Fiend Patron"],
    ["Wizard", "Evoker"],
  ].map(([className, name]) => entry(
    `subclass-${className.toLowerCase()}-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
    name,
    "subclass",
    `class-${className.toLowerCase()}`,
  )),
  ...["Acolyte", "Criminal", "Sage", "Soldier"].map((name) =>
    entry(`background-${name.toLowerCase()}`, name, "background")),
  ...[
    "Dragonborn", "Dwarf", "Elf", "Gnome", "Goliath",
    "Halfling", "Human", "Orc", "Tiefling",
  ].map((name) => entry(
    `species-${name.toLowerCase()}`,
    name,
    "species",
  )),
];

export const DND5E_2024_SRD_CATALOG = {
  sources: [DND5E_2024_SRD_SOURCE],
  entries: DND5E_2024_SRD_CATALOG_ENTRIES,
} as const;
