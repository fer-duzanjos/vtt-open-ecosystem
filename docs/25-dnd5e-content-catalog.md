# D&D Content Catalog and Character Builder Availability

## Purpose

The character builder must not hard-code a short list of options. It needs a catalog that can represent content from multiple rules editions and sources, then resolve what a specific campaign and character can select.

This catalog is metadata plus availability logic. A catalog entry does **not** imply that its complete rules text is implemented, that it is licensed for redistribution, or that it is enabled in a campaign.

## Separate the dimensions

Every option must carry independent metadata for:

- **Ruleset/edition:** for example, `dnd5e-2014` and `dnd5e-2024` are distinct identifiers.
- **Source:** the book, rules reference, authorized data package, third-party publication, or campaign homebrew from which the option originates.
- **Distribution classification:** open, licensed, third-party, homebrew, or unknown. This is provenance metadata, not a legal determination or permission to reproduce source text.
- **Content type:** class, subclass, species, background, feat, spell, equipment, proficiency, language, tool, feature, fighting style, invocation, maneuver, and other future types.
- **Prerequisites:** character level, class level, ability score, and later prerequisite relationships.
- **Campaign enablement:** the GM explicitly enables or disables each source for the campaign.
- **Implementation status:** implemented, metadata-only, or planned.

## Availability states

The resolver returns every catalog entry with an explicit state:

| State | Meaning |
|---|---|
| available | Correct ruleset, source enabled, prerequisites met, rules implemented |
| wrong-ruleset | Entry belongs to a different ruleset or edition |
| source-disabled | Source is not enabled in this campaign |
| prerequisite-unmet | Character does not meet one or more requirements |
| metadata-only | Entry can be identified and displayed, but mechanics are not implemented |
| not-implemented | Entry is planned but not available |

The interface should explain the reason. It may offer filters to hide unavailable options, but must not silently treat them as nonexistent. For a normal selection flow, only `available` entries are selectable.

## Character builder behavior

1. Select the campaign ruleset before showing choices.
2. Show core options for that ruleset and only sources enabled by the GM.
3. Filter options by character class, class level, character level, ability scores, and other prerequisites.
4. Show source attribution and implementation status on each option.
5. If an option is unavailable, explain whether the cause is edition mismatch, a disabled source, a prerequisite, or missing mechanics.
6. Preserve the exact source/ruleset identifiers on the character so later edits and imports use the same rules.
7. Never silently migrate a 2014 character to 2024 or the reverse.

## Initial application to the inspected character cases

- **Išthaya:** the Grave Domain must be representable as a subclass from its actual source. Its source should be enabled in the campaign before it appears as selectable content. The edition of the supplied sheet remains unconfirmed, so the import path must ask for confirmation rather than assume 2014.
- **We’e’ena:** the supplied sheet identifies the 2024 character-sheet version. Her options must be resolved against a 2024 ruleset package, not the current 2014 rules package. A limited import may preserve unsupported fields, but must not claim 2014 mechanical compatibility.

These examples guide schema and tests only. Personal character data and campaign narrative must not be added to the public catalog or test fixtures.

## Implementation boundary

The shared RPG Core package now provides a generic catalog resolver. It deliberately does not ship a complete D&D database or reproduce proprietary book text. The D&D rules packages will supply versioned catalog data and rules implementations independently.

The next implementation steps are:

1. Add versioned source metadata and open-content entries where redistribution is permitted.
2. Add authorized or user-provided content packages without copying material that cannot be redistributed.
3. Implement class/subclass/feat/spell/equipment catalogs and their prerequisite evaluators.
4. Connect the builder UI to the resolver and show reasons for unavailable options.
5. Add regression tests for each supported edition and source package.

## Acceptance criteria

- An option from another edition can never be selected accidentally.
- A GM can enable or disable a source per campaign.
- Prerequisites are evaluated against the character's current class levels, total level, and ability scores.
- The UI distinguishes metadata availability from implemented mechanics.
- Source provenance survives character creation, import, export, and later editing.
- No copyrighted source text is copied into the public repository without a verified right to redistribute it.


## Official open-content references

The source registry must distinguish the two fifth-edition rules generations and their corresponding open references:

- **SRD 5.1** is the reference for the 2014-era fifth-edition rules. Wizards of the Coast released it under CC-BY-4.0; the exact attribution statement supplied in the document must be followed when using its content. See the [official SRD 5.1 PDF](https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf).
- **SRD 5.2.1** is based on the 2024 revised rules (also described as 5.5e by the publisher). It is a separate rules reference, not a drop-in replacement for SRD 5.1. See the [official SRD page](https://www.dndbeyond.com/srd) and [SRD 5.2.1 PDF](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf).
- The publisher's conversion guide identifies renamed, new, revised, and omitted rules between the SRD versions. Do not merge the datasets simply because both are fifth edition: [conversion guide](https://media.dndbeyond.com/compendium-images/srd/guide/converting-to-srd-5.2.1.pdf).

The public repository should use SRD material only with the required attribution and preserve the exact SRD version. The SRD does not include every option from the published books; non-SRD subclasses, feats, spells, species, settings, and other book content must not be assumed freely reproducible. Record source provenance and implementation separately, and use licensed/user-provided references or metadata-only records where appropriate.

These references establish the version and attribution boundaries; they do not provide blanket permission to copy every official book option.


## First versioned data package: SRD 5.1

The 2014 package now includes a **metadata-only seed catalog** for the SRD 5.1 character options:

- 12 core classes and the corresponding SRD subclass entries.
- The SRD's listed player species and subrace/variant entries.
- Acolyte as the sample background.
- Grappler as the SRD feat.

This seed is deliberately marked `metadata-only`. It establishes searchable names, categories, ruleset identity, and source provenance; it does not claim complete character-builder mechanics or reproduce full rules text. The SRD itself confirms that only one background and one feat are included, so the builder must not pretend this is a complete 2014 character option library.

The Grave Domain is intentionally absent from this SRD 5.1 seed. It must be represented by a separate catalog record associated with its actual published source and campaign source enablement. It must not be silently attributed to the SRD.

Required attribution for SRD 5.1 is recorded in the source documentation and must accompany any redistributed SRD-derived content. The source record is not permission to copy non-SRD material.

## Second versioned data package: SRD 5.2.1

A separate `packages/dnd5e-2024` package now seeds the 2024-era SRD 5.2.1 character options. It is intentionally isolated from the 2014 package and uses the ruleset identifier `dnd5e-2024`.

The metadata-only seed currently records:

- 12 classes and the 12 subclasses listed in the SRD 5.2.1 contents.
- The four SRD backgrounds: Acolyte, Criminal, Sage, and Soldier.
- The nine SRD species: Dragonborn, Dwarf, Elf, Gnome, Goliath, Halfling, Human, Orc, and Tiefling.

The catalog does not claim that all 2024 character options are present. In particular, feat names and mechanics, spells, equipment, class progression, and character-creation rules still need their own verified records and implementation. The seed is not a complete 2024 character builder.

The SRD 5.2.1 document provides this required attribution for material derived from it:

> This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.

Use the attribution exactly as provided by the source when redistributing SRD-derived material. This metadata-only package currently stores names and provenance, not copied rules text. The SRD 5.2.1 contents and publisher's conversion guide are the source of truth for the version boundary; the two rules packages must remain separate.

## 2024 character-build validation foundation

The 2024 package now includes a first validation boundary for a **single-class character build**. It checks:

- Character identity and level bounds.
- That the chosen class, species, and background exist in the 2024 SRD metadata catalog and have the expected content types.
- That a selected subclass belongs to the chosen class.
- That subclass selection is not made before level 3, and that a subclass is present from level 3 onward in this single-class flow.
- That selected metadata-only options produce an explicit implementation warning.

This is intentionally not yet a full character creator. It does not calculate ability scores or background ability-score choices, origin feats, equipment, class progression, hit points, proficiencies, spellcasting, or derived statistics. Multiclass creation is also out of scope for this first validator. Those systems need their own version-specific rules data and tests before the build can be treated as rules-complete.

The validator is a guard around selected catalog identities, not a claim that an otherwise valid build is playable with fully automated mechanics.



## 2024 background origin-selection validation

The 2024 package now records the four SRD 5.2.1 backgrounds' eligible ability scores, fixed Origin feat, two skill proficiencies, and tool proficiency as metadata. It also validates the background ability-score increase pattern:

- Increase one eligible score by 2 and a different eligible score by 1; or
- Increase all three eligible scores by 1.
- No resulting ability score may exceed 20.

The validator receives the six base ability scores and proposed increases, returns validation issues, and identifies the background's fixed Origin feat. It does not apply the increases to the character, implement feat effects, grant proficiency mechanics, or generate equipment. Those remain separate systems. The values were checked against the official [SRD 5.2.1 Character Origins section](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=83).


## 2024 ability-score generation

The 2024 package now validates the three SRD 5.2.1 generation methods before background increases:

- **Standard array:** the six values 15, 14, 13, 12, 10, and 8, each used once.
- **Point cost:** six scores from 8 to 15, with a maximum spend of 27 points using the SRD cost table.
- **Random generation:** six integer totals from 3 to 18. The package validates the resulting totals; it does not roll dice or verify the underlying four-dice/drop-lowest procedure.

The package also provides a unique assignment of the six generated scores to the six abilities and the standard ability modifier calculation. Background increases remain a separate validation step, so the builder can preserve the order of generation, assignment, and origin adjustments. The reference is the official [SRD 5.2.1 ability-score section](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=21).


## Integrated 2024 character-creation validation

The package now exposes a single orchestration function for the implemented level-one creation steps. It validates the selected build, validates the chosen ability-score generation method, assigns the six scores to abilities, validates the background's permitted increases, and returns the resulting ability scores plus the granted Origin feat identifier.

The orchestration preserves the sequence: generated scores are assigned first, then background increases are applied. Invalid earlier steps prevent a final character preview from being returned. This remains a partial character-creation workflow: species traits, class features, proficiencies as mechanics, equipment selection, languages, hit points, spellcasting, and persistence are not included.


The integrated creation validator also carries implementation warnings from the selected catalog entries through to the final validation result. A valid selection of metadata-only content is not presented as fully implemented: consumers receive the warning alongside the computed ability-score preview.


## 2024 language selection

The 2024 package now catalogs the SRD 5.2.1 Standard Languages and Rare Languages as separate sets. The origin-selection validator grants Common automatically and requires exactly two distinct additional choices from the Standard Languages table. It rejects duplicate choices, Common as an additional choice, and Rare Languages in this basic origin-selection step. Languages granted by class features or other specific rules must be added through their own feature-grant path rather than bypassing this validator.

The standard and rare language lists follow the official [SRD 5.2.1 Character Creation language tables](https://media.dndbeyond.com/compendium-images/srd/5.2/SRD_CC_v5.2.1.pdf#page=20). Primordial is represented as one language identifier; its Aquan, Auran, Ignan, and Terran dialects are mutually intelligible according to the SRD.
