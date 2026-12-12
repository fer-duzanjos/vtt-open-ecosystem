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
