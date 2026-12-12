# RPG Core Engine Foundation

## Scope
This milestone creates the first executable package boundaries:
- `packages/rpg-core`: system-agnostic primitives shared by companion tools and the independent VTT.
- `packages/dnd5e-2014`: ruleset-specific calculations for D&D 5e (2014).

The packages are intentionally small. They establish separation and test conventions before character sheets, combat, spellcasting, persistence, or platform adapters are implemented.

## RPG Core: dice
The first primitive is a deterministic-testable dice roller:
- Supports a positive integer number of dice and integer die sizes of at least two sides.
- Returns individual die results and their total.
- Accepts an injectable random source so tests do not depend on nondeterministic randomness.
- Rejects invalid random samples and invalid inputs.

The default random source is `Math.random`. This is suitable for a local game prototype, not a cryptographically secure source for adversarial or money-related use.

## D&D 5e (2014): first rules calculations
- Ability modifier: `floor((score - 10) / 2)`.
- All 18 skills map to their governing ability; untrained, proficient, and expertise modifiers are supported.
- Saving throw modifiers include the relevant ability modifier and optional proficiency bonus.
- A minimal character domain object derives all six ability modifiers, all six saving throw modifiers, and all 18 skill modifiers from ability scores, total level, and proficiency selections.
- Ability scores accepted by this initial helper: integers from 1 through 30.
- Proficiency bonus is based on total character level, including combined multiclass character level:
  - Levels 1–4: +2
  - Levels 5–8: +3
  - Levels 9–12: +4
  - Levels 13–16: +5
  - Levels 17–20: +6

These are calculations, not a complete character model. Class-specific proficiency choices, expertise, temporary effects, saving throw proficiency, and skill proficiency are not yet represented.

## Test strategy
Each package uses the Node.js built-in test runner (`node:test`) and strict TypeScript compilation. This avoids adding a test framework dependency at the current stage.

GitHub Actions runs:
- The companion extension TypeScript/Vite production build.
- RPG Core compilation and unit tests.
- D&D 5e (2014) compilation and unit tests.

The test runner uses a supported Node.js 22 environment. A green CI result confirms compilation and unit tests in that runner, not live platform behavior.

## Architecture constraints
- Ruleset-specific logic belongs in the ruleset package, not in the generic core.
- Platform adapters must call domain services rather than calculate rules themselves.
- UI components must not become the source of truth for game mechanics.
- Dice generation is injectable so future server-authoritative rolls can replace the default random source without changing consumers.
- Keep packages dependency-light; add dependencies only when a concrete capability requires them.

## Next increments
1. Add typed character attributes and proficiency selections.
2. Add skill checks and saving throws as ruleset functions.
3. Add attack and damage calculations with explicit inputs.
4. Add conditions and temporary modifiers as composable effects.
5. Add combat turn/initiative primitives.
6. Connect the companion UI to the same domain contracts.

## Validation still requiring a developer's browser
The extension's live room lifecycle, permission updates, and cross-player behavior remain unverified until manual smoke testing in a browser. See [Owlbear prototype validation](13-owlbear-prototype-validation.md).

## D&D 5e (2014): d20 checks

The rules package now resolves:
- Ability checks using the selected ability modifier.
- Skill checks using the governing ability, total character level, and untrained/proficient/expertise state.
- Saving throws using the selected ability and saving throw proficiency.
- Normal rolls, advantage, and disadvantage. Advantage keeps the higher d20; disadvantage keeps the lower.
- Optional DC comparison, with success defined as total >= DC.

The d20 source is injectable for deterministic tests. A natural 1 or 20 is not treated as an automatic failure or success for generic ability checks or saving throws. Attack-roll critical rules will be implemented separately rather than leaking into generic checks.

Validation covers roll selection, modifier application, DC outcomes, natural results, and invalid inputs. These functions are ruleset-specific and remain independent of any user interface or platform adapter.

## D&D 5e (2014): character foundation

The character model now stores class levels as separate entries and derives total character level by summing them. Multiclass entries must use supported, unique class names; each class level and the combined character level are validated against the 1–20 range.

The optional combat profile stores resolved Armor Class, walking speed, initiative bonus, and hit points. Current, maximum, and temporary hit points remain separate. Maximum HP and AC are stored values rather than guessed calculations: equipment, class features, level-up hit point choices, and effects must be resolved by later domain services.

Initiative is derived from Dexterity modifier plus the explicit initiative bonus. This keeps feature-based bonuses separate from ability scores. The current model intentionally does not yet calculate armor formulas, hit point progression, hit dice, or other movement modes.

## D&D 5e (2014): hit point operations and initiative grouping

The rules package now includes focused operations for:
- Applying damage to temporary HP first, then current HP, with excess damage reported separately for later death/instant-death rules.
- Applying healing to current HP up to maximum without changing temporary HP.
- Replacing temporary HP through an explicit keep-or-replace choice; temporary HP are never added together.
- Grouping initiative from highest to lowest while preserving tied combatants as a group. An explicit tie-break value can order entries when the table has resolved it.

These helpers deliberately do not implement death saving throws, massive damage, unconsciousness, critical-hit consequences, or the full combat turn state machine. Those require their own rules-specific services and tests. Initiative tie groups are not silently adjudicated by the engine.

## D&D 5e (2014): death saving throws

The rules package now models death saving throw counters and outcomes:
- Rolls of 10–19 add one success; rolls of 2–9 add one failure.
- A natural 1 adds two failures.
- A natural 20 restores 1 hit point, clears both counters, and returns the character to a conscious state.
- Three successes make the character stable; three failures mean death.
- Damage while dying adds one failed save, or two failures if the damage is a critical hit.

The helper validates state transitions and does not roll dice itself; callers provide the resolved d20 result. This keeps randomness in the shared dice/check layer and makes rules outcomes deterministic and testable.

## Generic combat turn state

The system-agnostic RPG Core package now provides a small combat turn state machine:
- Starts a combat round with a caller-supplied, already-resolved turn order.
- Advances through eligible combatants and increments the round on wraparound.
- Allows a combatant to be marked ineligible to take turns and skips them.
- If the active combatant becomes ineligible, the state advances immediately.

The core does not decide initiative, death, unconsciousness, incapacitation, surprise, or turn order tie-breaks. Ruleset services and the GM resolve those questions and pass the resulting order/eligibility into this generic tracker. The helper is deterministic and contains no UI or platform dependencies.

## D&D 5e (2014): attack roll resolution

The rules package now resolves attack rolls from an explicit attack modifier and target Armor Class:
- A total equal to or greater than AC hits.
- A natural 20 on the selected d20 is a critical hit and hits regardless of AC.
- A natural 1 on the selected d20 is an automatic miss.
- Advantage and disadvantage are resolved by the shared d20 check helper before the attack outcome is determined.

The helper does not infer an attack modifier from a weapon or character. Weapon properties, proficiency eligibility, ability selection, range, cover, and situational modifiers must be resolved by later character/equipment/combat services. Critical damage dice and damage-type application are also separate follow-up work.

## D&D 5e (2014): typed damage defenses

The rules package now recognizes the 13 standard damage types and applies a target's explicit damage defenses:
- Resistance halves damage, rounding down.
- Vulnerability doubles damage.
- Immunity reduces damage of that type to zero.
- Resistance and vulnerability to the same damage type cancel each other.
- Immunity takes precedence over the other two defenses.

This helper adjusts one damage type at a time. It does not infer defenses from character features, equipment, or conditions, and it does not apply the resulting damage to hit points; those responsibilities remain separate so multiple damage components can be resolved transparently.
