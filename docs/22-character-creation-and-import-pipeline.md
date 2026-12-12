# Character Creation and Import Pipeline

## Goal

Character creation must support multiple entry paths while converging on one canonical character model:

1. Native guided character creation.
2. Import from an exported character file or supported platform format.
3. Assisted creation from a natural-language brief, with review before saving.
4. Manual completion or correction of any imported/drafted character.

Import should reduce repetitive data entry, not promise perfect conversion from every source. The system must explain what was imported, what was not recognized, and what requires user confirmation.

## Roll20-first investigation

The first external format to investigate is a character sheet originating from Roll20, especially D&D 5e (2014).

Important distinction: Roll20's Character Vault documentation describes moving character snapshots between games and the Vault. That workflow is not, by itself, evidence of a universal downloadable JSON export format. Roll20 character sheets also vary by game system and sheet implementation. Some individual sheets provide their own import/export features, but this is not universal.

Therefore:
- Do not assume every Roll20 character can be exported as JSON.
- Do not scrape private application state, use undocumented endpoints, bypass access controls, or automate account sessions.
- Start with user-provided files and formats the user is authorized to export or download.
- Inspect a real sample file before committing to a parser or claiming field-level compatibility.
- Treat PDF as a possible print/export artifact, not as a guaranteed lossless data format.
- Keep the importer modular by source and sheet version.

## Import experience

### Step 1 — Select source

The user chooses a source (initially "Roll20") or a generic file import. Supported formats should be shown explicitly for each source. The user can also upload a file without identifying the source; the importer may attempt format detection but must ask when uncertain.

### Step 2 — Inspect before importing

The importer reads the file in a sandboxed, resource-limited process and produces a preview:
- detected source, sheet/system and probable rules version;
- character identity and class/level;
- recognized ability scores, combat stats, skills and proficiencies;
- HP, hit dice, speed, initiative, AC, saving throws and death-save state where present;
- features, traits, resources, spells, spell slots, equipment and inventory;
- portrait/token image references only when actually present and legally/technically available;
- unsupported, ambiguous, malformed, duplicated or conflicting fields.

Never execute scripts, macros, embedded active content, or imported code. Treat all uploaded content as untrusted data.

### Step 3 — Map to canonical model

Use a source-specific adapter to convert into a versioned, platform-neutral intermediate representation, then validate and map into the canonical character model.

Suggested pipeline:

`file → source detector → parser → normalized character draft → ruleset validator → field mapping → review → canonical character`

Do not bind the canonical model directly to one source's field names. Preserve source field paths and raw values as import provenance where appropriate, without retaining unnecessary personal data.

### Step 4 — Review and resolve

Show a side-by-side or grouped review:
- imported value;
- normalized value;
- confidence/status;
- action needed.

Field statuses:
- exact: direct, unambiguous mapping;
- normalized: safe format conversion;
- derived: recalculated by our rules engine and shown as a suggestion;
- ambiguous: multiple plausible mappings; user must choose;
- unsupported: cannot be represented yet;
- invalid: conflicts with the selected ruleset or fails validation.

Do not silently overwrite an imported value with a calculated value. For example, imported AC may depend on armor, shield, Dexterity, class features, and temporary effects. Show the source value and the calculated result separately when they differ.

### Step 5 — Create and reconcile

Only after user confirmation should the draft become a canonical character. The user can:
- create a new character;
- merge into an existing character after reviewing conflicts;
- save as a draft;
- cancel without persisting.

The import operation must be idempotent within an import session and must not create duplicate features, items, spells or resource pools when retried.

## First real PDF fixtures inspected (2026-12-12)

Two user-provided Roll20 character PDFs were inspected. They establish that the initial importer must support a multi-page, visually formatted character-sheet PDF rather than assuming a simple JSON payload.

### Fixture A — Išthaya

- 18 pages.
- Page 1 identifies Išthaya as a level 12 Cleric, Grave Domain, Reborn, Hermit; the sheet shows proficiency bonus +4, AC 18, and a spellcasting ability of Wisdom with spell save DC 16 and spell attack bonus +8.
- Pages 3–4 contain spellcasting, prepared spells, spell slots, appearance, background/personality, equipment, and currency.
- Pages 5–7 contain defenses, senses, proficiencies, attacks, actions, reactions, and feature descriptions.
- Later pages continue the spell list and supporting character details.
- The PDF's visible metadata does not establish a definitive rules edition. The importer must mark edition as unknown until confirmed or reliably detected; class/level alone is not sufficient.

### Fixture B — We’e’ena

- 15 pages.
- The URL printed on page 1 includes `sheet_shortname=dnd2024byroll20`, providing explicit evidence that this fixture uses the Roll20 2024 sheet.
- Page 1 identifies We’e’ena as a level 4 Elf Druid, Circle of the Land, Acolyte; it shows Wisdom 20, proficiency bonus +2, AC 14, current/max HP 19/31, speed 35 ft, and passive Perception 17.
- Pages 3–4 contain spellcasting, spell slots, cantrips/prepared spells, appearance, backstory/personality, languages, equipment, and currency.
- Pages 5–6 contain defenses, senses, proficiencies, attacks, actions, bonus actions, reactions, and free actions.
- Page 6 explicitly lists Wild Shape and Dismiss Wild Shape as separate bonus-action entries in this sheet's combat reference.
- Pages 7 onward contain spell descriptions and further spellcasting details.

### What these samples change

1. PDF support is now a concrete first-import target, but it must be a layout-aware parser with page-aware extraction; the PDFs are not a single flat table.
2. The importer must detect and preserve sheet version and rules edition independently from character class and level.
3. The first two fixtures must be separate regression tests. They must not be merged into a single assumed schema.
4. Preserve source values as imported; do not "correct" apparent inconsistencies during parsing. Report conflicts for review.
5. The 2024 We’e’ena sheet must not be silently normalized into the 2014 rules package. It needs a distinct ruleset adapter or a safe, explicitly limited import mode that preserves unsupported 2024 features as custom/unresolved data.
6. The Išthaya fixture's rules edition remains unconfirmed; do not label it 2014 without evidence.
7. These PDFs contain personal character narrative and campaign details. Use them only for this requested import-format analysis; do not add their contents to public fixtures or repository commits.

## Canonical data mapping

The first D&D 5e (2014) adapter should investigate these groups:

| Group | Example fields | Notes |
|---|---|---|
| Identity | name, species/race, background, alignment, portrait | Keep free-text identity and campaign-specific labels |
| Classes | class, subclass, class level, multiclass levels | Character level is not the same as an individual class level |
| Abilities | STR, DEX, CON, INT, WIS, CHA | Store base scores; calculate modifiers |
| Proficiencies | saves, skills, tools, weapons, armor, languages | Preserve proficiency/expertise levels and source |
| Combat | AC, HP, temporary HP, hit dice, speed, initiative | Recalculate only with visible reconciliation |
| Attacks | weapon, attack bonus, damage, range, properties | Preserve custom attacks with source metadata |
| Features | class features, subclass features, feats, racial/species traits | Preserve level/source and choice data |
| Resources | uses, points, dice, recovery schedule | Map to shared resource-pool model |
| Spellcasting | ability, known/prepared spells, spellbook, slots, Pact Magic | Do not collapse distinct spellcasting systems |
| Inventory | equipment, armor, weapons, currency, attunement | Keep item quantities and equipped state |
| Conditions/effects | exhaustion, concentration, temporary effects | Distinguish persistent rules state from visual markers |
| Narrative | personality, ideals, bonds, flaws, biography, notes | Preserve user-authored text without rewriting |
| Links/media | avatar, token image, handout references | Import only when available and authorized |

## Ruleset and version validation

- Ask or detect whether the source represents D&D 5e (2014), 2024, or another ruleset.
- Do not reinterpret 2014 content using 2024 rules by default.
- Keep unsupported optional rules and third-party content as clearly labeled custom entries until supported.
- Multiclass characters must retain individual class levels and class-specific feature progressions.
- Store import source, timestamp, parser version, ruleset version, and mapping decisions for audit and future re-import.
- Do not treat an imported character sheet as proof of ownership or license to redistribute copyrighted text/art.

## PDF and image-based import

If the source is PDF:
- prefer embedded text extraction;
- use page layout and table/checkbox detection where needed;
- use OCR only when text is not extractable;
- keep page/region references for values that require user verification;
- detect checkboxes and handwritten/overlaid values conservatively;
- never claim certainty when OCR confidence is low.

If the source is an image:
- OCR and visual extraction produce a draft only;
- ask the user to confirm uncertain fields;
- preserve the original image only if the user explicitly chooses to retain it.

PDF/image import is a secondary route until a real sample establishes its structure and extraction quality.

## Export and portability

The canonical character model should eventually export to a documented, versioned JSON format owned by this project. This enables backups, migration between campaigns, and future adapters for other systems. Export must include schema version, ruleset/version, stable IDs, and provenance metadata while excluding secrets or private notes unless the user explicitly selects them.

## Security and privacy

- Validate file type by content, not extension alone.
- Limit file size, decompression, parsing time, and nested structures.
- Reject executable formats and never evaluate embedded scripts.
- Sanitize text before rendering; do not render imported HTML.
- Avoid uploading character files to third-party AI/OCR providers by default.
- Explain when an optional external service is used and obtain consent.
- Keep GM-only secrets, private player notes, and hidden campaign data outside shared exports unless explicitly included by an authorized user.
- Provide deletion of the temporary import file and draft.

## Testing plan

Build a fixture corpus from user-authorized, anonymized samples:
1. Roll20 D&D 5e (2014) sheet export or download, once its actual file format is inspected.
2. A printed/exported PDF of that sheet, if available.
3. A character with multiclassing.
4. A character with prepared/known spells and class resources.
5. A character with custom attacks, items, feats, and notes.
6. A partially completed sheet.
7. A malformed or adversarial file.

Tests must verify parser correctness, field mapping, validation, no data loss for supported fields, explicit reporting for unsupported fields, safe handling of malicious content, and idempotent retries.

## Initial acceptance criteria

- A user can start from a supported imported file and avoid re-entering recognized fields.
- The importer displays a reviewable preview before creating a character.
- Unknown or ambiguous fields are never silently discarded or guessed.
- The resulting character uses the same canonical model as native character creation.
- Imported resources, forms, features and spellcasting connect to the rules engine only after validation.
- Importing never executes file-provided code or silently calls external services.
- A source adapter can be added without changing the canonical character schema.
- A real Roll20 sample is inspected before declaring specific Roll20 file-format support.

## Research references

- Roll20 Character Vault overview: https://wiki.roll20.net/Roll20_Characters
- Roll20 character sheet import overview: https://wiki.roll20.net/Character_Sheets/Import
- Roll20 character sheet concepts: https://wiki.roll20.net/Character_Sheets
- Roll20 character sheets vary by game/system and some have their own importers; see the source-specific documentation before implementing an adapter.

These sources describe Roll20's documented character movement and sheet ecosystem. They do not establish a universal raw-file export for all sheets. The exact file supplied by the user is the source of truth for the first implementation.
