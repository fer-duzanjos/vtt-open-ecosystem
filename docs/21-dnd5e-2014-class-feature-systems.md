# D&D 5e (2014): Class Feature Systems

## Purpose and scope

This document expands the rules-engine and character-sheet requirements from two examples (Druid and Barbarian) to all twelve core D&D 5e (2014) classes. The goal is not to create twelve unrelated implementations. It is to identify reusable feature patterns, then implement class and subclass rules as data-driven, testable modules.

The initial rules baseline is the 2014 ruleset. Do not silently mix 2024 rules, playtest material, optional variants, third-party subclasses, or setting-specific rules into this package. Each expansion must identify its source, publication/version, license status, and whether it is enabled by the campaign.

## Design principles

1. A character has one canonical identity and one canonical character record.
2. Temporary states, alternate forms, summoned entities, companions, resources, and effects are linked records—not duplicate character sheets.
3. A feature declares its activation cost, action type, target constraints, duration, resource cost, ending conditions, effects, and recovery rule.
4. Rules effects are authoritative and separate from token presentation. A token can display a state but cannot silently define it.
5. Class features and subclass features use the same extensible feature contract.
6. Multiclass characters can receive features from multiple classes without duplicating shared resources or incorrectly stacking features.
7. The engine must support automation and manual/GM resolution. A campaign can disable automation or override a result with an auditable reason.
8. Content provenance and licensing are recorded. Do not copy non-SRD proprietary text or reproduce book content merely because it is useful for implementation.

## Reusable feature categories

| Category | Examples | Engine capability |
|---|---|---|
| Resource pool | Ki, sorcery points, superiority dice, lay on hands | Capacity, current amount, spending, recovery, conversion |
| Limited-use feature | Rage, Action Surge, Channel Divinity, Bardic Inspiration | Uses, recharge schedule, eligibility, activation |
| Temporary mode | Rage, Bladesong-like or defensive stances where applicable | Active state, duration, modifiers, end conditions |
| Alternate form | Wild Shape and other authorized shape-changing features | Alternate statistics, appearance, movement, senses, HP pool, equipment handling |
| Companion or summon | Ranger companion and class/subclass summons | Separate entity linked to owner, initiative, commands, dismissal, persistence |
| Ongoing effect | Auras, marks, curses, concentration, protective effects | Source, targets, radius/area, duration, stacking, removal |
| Triggered reaction | Uncanny Dodge, Counterspell-like feature interactions, defensive reactions | Trigger window, reaction availability, eligibility, resolution |
| Passive modifier | Expertise, Fighting Style, Rage resistances while active | Derived-stat pipeline, stacking rules, provenance |
| Spellcasting model | Full/half/third progression, Pact Magic, prepared/known spells | Slot pools, spell lists, preparation, casting ability, recovery |
| Choice/progression | Subclass, maneuvers, invocations, metamagic, spells | Level-gated choices, prerequisites, replacement and retraining policy |

## Class-by-class feature inventory

This is an architectural inventory, not a complete transcription of class rules. Exact numerical values and text must be implemented from licensed/authorized rules references and covered by focused tests.

### Barbarian
- Core state: Rage as a temporary mode with activation, uses, duration/ending conditions, damage bonus, resistances, advantage rules, and restrictions.
- Progression: Rage uses and damage bonus scale by Barbarian level.
- Other reusable patterns: Danger Sense, Reckless Attack, Extra Attack, Fast Movement, Feral Instinct, Brutal Critical, Relentless Rage, Persistent Rage, Indomitable Might, Primal Champion.
- Subclasses can add Rage variants or extra effects; these should attach effects to the Rage state rather than create separate character records.
- Tests: resource expenditure/recovery, eligibility, active effects, turn-based ending conditions, unconsciousness, armor restrictions, multiclass level handling.

### Bard
- Core resource: Bardic Inspiration dice, die size progression, uses based on Charisma, recovery, recipient tracking, expiry, and consumption.
- Ongoing/triggered patterns: Countercharm, Cutting Words and other reaction-based inspiration uses, Font of Inspiration, Magical Secrets.
- Subclass features may change how an inspiration die is spent or what it affects; represent these as feature-specific spend handlers.
- Tests: one die per recipient where required, expiry, die scaling, reaction timing, resource recovery, and target eligibility.

### Cleric
- Core resources: Spellcasting and Channel Divinity uses; domain features can add alternative Channel Divinity options.
- Ongoing patterns: concentration, healing, domain effects, protective effects, and persistent auras/zones where granted.
- Channel Divinity is a shared feature family: multiclassing with Paladin does not grant a second independent pool merely from gaining the feature again; apply the multiclass rules and class-level progression.
- Tests: shared pool semantics, alternative options, saving throws, targets, duration, concentration, and recovery.

### Druid
- Core systems: prepared spellcasting, Wild Shape uses, beast-form eligibility, alternate statistics, form HP, excess damage transfer, duration, and reversion.
- Form state must preserve the character's canonical identity and retain/replace statistics exactly as the 2014 rules specify. It must not be modeled as a second player character.
- Subclasses can alter form eligibility, uses, or grant other transformation-like states; implement these as extension rules with explicit provenance.
- Tests: CR and movement restrictions by Druid level, form stat resolution, equipment, senses, speech, spellcasting limitations, concentration persistence, HP transfer, duration, and voluntary/forced reversion.

### Fighter
- Core limited-use features: Second Wind and Action Surge.
- Subclass resource patterns: Battle Master superiority dice and maneuvers; other subclasses may add charges, reactions, temporary states, or alternate combat entities.
- Progression patterns: Fighting Style, Extra Attack, Indomitable, ability score improvements/feats.
- Tests: action economy, recovery, resource scaling, maneuver triggers, reaction windows, and multiclass Extra Attack rules (features do not stack merely because gained twice).

### Monk
- Core resource: Ki points, maximum based on Monk level, short-rest recovery, and feature-specific spending.
- Core derived rules: Martial Arts die progression, unarmored movement, Unarmored Defense, Ki-empowered strikes.
- Subclass features can add disciplines, transformations, defensive states, teleportation, or resource expenditures.
- Tests: Ki spending and recovery, prerequisites, action/bonus action/reaction costs, movement modifiers, unarmored conditions, and feature interactions.

### Paladin
- Core resources: Lay on Hands pool; spell slots; Channel Divinity options from Sacred Oath; later features may add other uses.
- Ongoing patterns: auras with radius and ally eligibility, smite effects, condition removal, defensive bonuses, and persistent states.
- Tests: pool spending, healing caps, aura membership as tokens move, multiple aura sources, concentration and spell-slot expenditure, multiclass Channel Divinity rules.

### Ranger
- Core systems: spellcasting progression, exploration/terrain/enemy features, combat modifiers, and subclass-dependent companion entities.
- Companion support must be a linked entity with its own statistics, HP, initiative/turn policy, commands, owner permissions, and dismissal/death handling—not a cosmetic token or a duplicate player character.
- Tests: companion lifecycle, initiative, command/action constraints, resource recovery, favored-target/terrain logic, and subclass-specific feature prerequisites.
- Distinguish the 2014 baseline from optional class feature variants and later revisions.

### Rogue
- Core systems: Sneak Attack eligibility and scaling, Cunning Action, Expertise, Thieves' Cant, Uncanny Dodge, Evasion, Reliable Talent, and Stroke of Luck.
- Key reusable patterns: conditional damage, once-per-turn limits, bonus-action options, reaction-based damage reduction, passive proficiency changes.
- Tests: advantage/ally adjacency conditions, finesse/ranged weapon requirements, once-per-turn behavior, reaction availability, and passive derived-stat updates.

### Sorcerer
- Core resources: Sorcery Points, Font of Magic conversions between points and spell slots, Metamagic selections and application costs.
- Spellcasting differs from prepared casters; track known spells and slots separately from the sorcery-point pool.
- Tests: point capacity, conversions, slot creation/expiration rules, Metamagic eligibility, stacking restrictions, and multiclass spell-slot interactions.

### Warlock
- Core system: Pact Magic slot progression and recovery, distinct from ordinary Spellcasting slot progression.
- Choices: Eldritch Invocations, Pact Boon, patron features, and Mystic Arcanum at higher levels.
- Ongoing patterns: curses/marks, summoned or pact-linked entities, persistent effects, and at-will abilities.
- Tests: Pact Magic recovery, multiclass interaction with Spellcasting, invocation prerequisites, replacement/choice progression, and spell-level limits.

### Wizard
- Core systems: spellbook, prepared spells selected from the spellbook, ritual casting where applicable, Arcane Recovery, and school/subclass features.
- Spellbook is character-owned data and must not be conflated with prepared spells or known spells.
- Tests: preparation limits, spellbook availability, ritual eligibility, Arcane Recovery constraints, copying/provenance metadata, and multiclass spellcasting.

## Multiclassing and shared rules

Multiclassing is a first-class requirement, not a later patch. Feature definitions must distinguish:
- character level from class level;
- proficiency bonus from class-specific progression;
- shared resource pools from independently granted pools;
- features that explicitly combine from features that do not stack;
- Spellcasting slot progression from Pact Magic;
- prerequisites and minimum ability scores;
- class feature choices and subclass progression.

The 2014 multiclass rules specifically call out interactions including Channel Divinity, Extra Attack, Unarmored Defense, and Spellcasting. These require explicit compatibility tests; do not assume that duplicate feature names mean duplicate benefits.

## Feature contract (proposed)

Each feature definition should be declarative where possible:

- stable `featureId`, `classId`, optional `subclassId`, source reference and rules version;
- unlock requirements based on class level, character level, choices, and prerequisites;
- activation type: passive, action, bonus action, reaction, no action, or special;
- target/trigger constraints;
- resource costs and recovery schedule;
- duration and ending conditions;
- effects expressed through typed modifiers, conditions, damage/healing, movement, senses, temporary states, zones, or linked entities;
- stacking and replacement policy;
- automation policy: automatic, prompt, GM adjudication, or manual;
- localization keys rather than hard-coded UI text.

The contract should not become a generic scripting escape hatch. Use a small typed effect vocabulary and reviewed resolvers. Arbitrary code execution from imported character data or third-party feature definitions is out of scope.

## Character sheet and token implications

The sheet should expose:
- class/subclass levels and feature progression;
- resource pools with clear maximum/current values and recovery controls;
- active modes, forms, concentration, conditions, and ongoing effects;
- companion/summon entities linked to their owner;
- prepared/known spells, spellbook, Pact Magic and ordinary slots as distinct models;
- action economy and available reactions;
- feature source, activation requirements, and expiration.

The token should be a projection of canonical state:
- form changes can update token appearance and derived statistics;
- conditions, unconsciousness, death saves, HP, concentration, and active effects can update token indicators;
- companions/summons get their own linked tokens;
- local display preferences (hide names, portraits, markers, particles) must never alter shared rules state.

## Implementation order

1. Stabilize generic feature/resource/state contracts and tests in RPG Core.
2. Implement class progression metadata for all twelve classes.
3. Implement core-class feature resolvers in dependency order: resources and action economy; Bardic Inspiration, Channel Divinity, Action Surge/Second Wind, Ki, Lay on Hands, Sneak Attack, Sorcery Points/Metamagic, Pact Magic, Arcane Recovery, then advanced features.
4. Complete Druid Wild Shape and Barbarian Rage with full 2014 edge cases.
5. Add companion/summon lifecycle and token projection.
6. Add subclass feature packs only after the base feature contract is stable and source/licensing is reviewed.
7. Add multiclass integration and regression tests across combinations.
8. Add localized UI strings and rendered character-sheet tests.

## Acceptance criteria

- All twelve classes can be represented without class-specific schema forks.
- Class and subclass features can be added as data and typed resolvers.
- Resources, durations, triggers, reactions, conditions, and effects are auditable and testable.
- A character can have multiple compatible active effects without losing or duplicating identity.
- Conflicting modifiers are detected and resolved according to explicit stacking rules, never by accidental last-write-wins.
- Companion and summon entities are linked, permission-aware, and independently represented on the map.
- Multiclass rules are tested and do not double-count features or resources.
- Rules version and content provenance are visible to maintainers and campaign administrators.
- Core play remains possible with automation disabled; the GM can resolve exceptional cases manually.

## Research references

- D&D Beyond, Basic Rules (2014), Classes: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
- D&D Beyond, Basic Rules (2014), Customization Options / Multiclassing: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/customization-options
- Wizards of the Coast, Basic Rules player character sheet (2014): https://media.wizards.com/2015/downloads/dnd/BasicRules_Playerv3.4_PF.pdf
- Wizards of the Coast, Sage Advice Compendium (rules clarifications): https://media.wizards.com/2020/dnd/downloads/SA-Compendium.pdf

These references support the inventory and architectural requirements. They do not grant permission to reproduce non-SRD rule text. Confirm the applicable license before shipping rules content.


## Implemented Barbarian Rage resolver coverage

The D&D 5e (2014) package now includes an initial executable Rage resolver layer:

- Progression metadata for uses per long rest, damage bonus, duration, activation action, heavy-armor restriction, and unconsciousness ending.
- Eligibility check for Rage activation.
- Turn-end ending check based on hostile attacks or damage taken since the previous turn.
- Damage bonus resolver limited to melee weapon attacks using Strength.
- Resistance composition for bludgeoning, piercing, and slashing damage, preserving existing defenses without duplicate entries.
- Strength ability checks and Strength saving throws gain advantage while raging; an existing disadvantage cancels that advantage.
- Explicit metadata for spellcasting and concentration restrictions while raging.

Automated tests cover the new damage and Strength-roll integrations. This is still a rules resolver, not yet a complete combat action flow: resource expenditure, bonus-action availability, automatic state activation/expiration, and concentration lifecycle integration remain to be connected to the character/combat state.


## Implemented Wild Shape form resolver

The D&D 5e (2014) package now exposes `resolveWildShapeForm` in `packages/dnd5e-2014/src/wild-shape-form.ts`.

The resolver:
- Uses the beast's Strength, Dexterity, and Constitution while retaining the druid's Intelligence, Wisdom, and Charisma.
- Uses the beast's AC, movement speeds, hit point maximum, senses, and speech capability.
- Retains character skill and saving throw proficiencies, adding beast proficiencies and selecting the higher applicable proficiency bonus.
- Explicitly marks spellcasting as unavailable while transformed.
- Leaves the original character object and original HP pool untouched; the existing Wild Shape HP state remains responsible for damage and reversion.

Tests cover retained mental scores, replaced physical statistics, skill proficiency selection, saving throw proficiency selection, senses, speech, spellcasting restriction, and malformed beast profiles.

Still not implemented: a curated beast stat-block catalogue, form-specific attacks/actions, equipment meld/drop rules, size and carrying capacity, special traits, concentration-check flow, and full character-sheet/token activation lifecycle. The resolver is a rules-domain primitive, not yet a player-facing form picker.


## Spellcasting data implementation status

The package now has a typed spell access and slot-eligibility foundation in `src/spellcasting.ts`. It distinguishes known, prepared, spellbook, and always-prepared entries; ordinary spell-slot pools from Pact Magic pools; and the character's current ability to cast spells. It does not yet calculate each class's preparation/known-spell progression or multiclass slot totals. Those values must be resolved by class-specific rules modules before being supplied to the generic cast-eligibility resolver.

A spellbook entry is not automatically a prepared spell. Cantrips do not consume spell slots. A higher-level slot may be selected for a lower-level spell. The resolver only previews eligible pools and never spends resources.


### Multiclass slot calculation implementation

The package now includes a data-driven 2014 multiclass Spellcasting slot table resolver. Full, half, and subclass-gated third-caster contributions are calculated separately; ordinary spell slots are not inflated by Pact Magic levels. The resolver returns slot counts by level and does not decide spell access, preparation, or resource expenditure. See `src/multiclass-spell-slots.ts`.


### Rules-version and class-source boundary

The class identifier list includes Artificer for supported expansion content, but Artificer is not one of the twelve original 2014 Player's Handbook classes. Its class progression must carry its own publication/source metadata and must not be presented as core PHB content. The multiclass slot resolver therefore supports a distinct `half-rounded-up` contribution for Artificer, while the ordinary Paladin/Ranger half-caster contribution remains rounded down. Campaign ruleset configuration must decide whether the class and its source are enabled.
