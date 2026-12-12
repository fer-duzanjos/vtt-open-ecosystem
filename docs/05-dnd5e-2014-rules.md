# D&D 5e (2014) Rules Scope

## Purpose
Define the initial ruleset boundary for the RPG Core Engine. This document describes implementation scope, not a reproduction of a rulebook.

## Initial ruleset
- Rules family: Dungeons & Dragons 5th Edition
- Target: 2014 rules
- Initial reference: System Reference Document 5.1, subject to license and attribution review
- Rules variants and later revisions must be identified separately.

## Initial implementation scope
### Character fundamentals
Ability scores and modifiers, proficiency bonus, saving throw proficiencies, skill proficiencies, Armor Class, hit points and hit dice, speed, initiative, level, and class progression data.

### Dice and checks
Dice expressions, injectable random resolution, ability checks, skill checks, saving throws, advantage/disadvantage, and attack rolls.

### Combat
Initiative order, turns and rounds, action/bonus action/reaction/movement tracking, attack resolution, damage application, hit points, temporary hit points, and conditions with duration.

### Spell resources
Permitted spell definitions, spellcasting ability, save DC, spell attack modifier, spell slots, prepared/known spell state where applicable, concentration state, and interruption handling.

### Inventory
Item instances, equipment state, basic carrying and quantity tracking, and currency fields where relevant.

## Implementation rules
Keep calculations in the ruleset package, not UI components. Represent inputs explicitly and validate at boundaries. Make random number generation injectable for deterministic tests. Store source/version metadata. Test against independently verified rules references. Record ambiguous interpretations as configuration or open issues.

## Out of initial scope
Exhaustive support for every subclass, feat, item, monster, and optional rule; unlicensed third-party supplements; natural-language interpretation as authoritative rules; and full VTT lighting/vision simulation.

## Licensing note
SRD 5.1 is a candidate reference for the 2014 rules scope. Confirm exact license terms, attribution, and permitted use before distributing derived text or data. Do not assume non-SRD book content is reusable.