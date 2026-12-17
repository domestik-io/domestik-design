# DOM-77 — domestik-design: @domestik-io/tokens and @domestik-io/assets

> **For agentic workers:** executed with superpowers:subagent-driven-development. One implementer per task, one task review per task, final whole-branch review on Opus.

**Spec:** Linear DOM-77 (decisions, standards, acceptance criteria). Consumers: DOM-72 (docs-site, Astro Starlight theme), DOM-79 (future `@domestik-io/ui`, React).

**Goal:** a pnpm workspace that publishes two npm packages. `@domestik-io/tokens` turns DTCG JSON into a Tailwind v4 `theme.css` (semantic tokens, dark mode) and TypeScript token-name types. `@domestik-io/assets` ships the optimized logo SVGs, the favicons and self-hosted Inter and JetBrains Mono fonts. CI enforces the standards from DOM-77; writing them down is not enough.

**Repository (work only here):** `/Users/jmarie/dev/domestik-io/.claude/worktrees/domestik-tokens-assets-e50a26/domestik-design`, a git worktree of `domestik-io/domestik-design` on branch `dom-77-design-system`. Every command runs from there. Never touch `/Users/jmarie/dev/domestik-io/domestik-design` (the primary checkout). Do not push, do not publish.

## Global Constraints

- **Language:** code, identifiers, comments, commit messages, README, AGENTS.md: English. Conventional Commits (`feat(tokens): …`, `chore: …`, `ci: …`, `test(tokens): …`, `docs: …`). End every commit message with the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **Versions (checked against npm on 2026-12-17; use these exact versions, caret ranges allowed in devDependencies but the lockfile pins):** Node LTS 26.15.1 (`.nvmrc` = `26.15.1`, `engines.node` = `>=26.15.1 <27`), pnpm 12.29.0 (`"packageManager": "pnpm@12.29.0"`), tailwindcss / @tailwindcss/cli 4.3.5, eslint 10.17.0, typescript-eslint 8.76.0, prettier 3.10.3, prettier-plugin-tailwindcss 0.8.1, stylelint 18.2.0, stylelint-config-standard 41.1.0, knip 6.56.2, svgo 4.1.0, vitest 5.1.2, eslint-plugin-better-tailwindcss 4.12.0, @fontsource-variable/inter 5.3.2, @fontsource-variable/jetbrains-mono 5.3.1, sharp 0.35.6, @commitlint/cli and @commitlint/config-conventional 21.3.0, tsx 4.23.16. **TypeScript:** latest is 7.0.2; use it only if typescript-eslint 8.76.0's `peerDependencies` accept it. Otherwise use the newest TypeScript version they accept, and say which in the report. The same rule applies to ESLint 10 versus typescript-eslint.
- **Local pnpm:** the machine has pnpm 10.30 and Node 26.13 (CI uses 26.15.1); Node 26 ships no corepack. Run pnpm as `npx -y pnpm@12.29.0 …` so the lockfile is written by the pinned version.
- **ESM only, TypeScript strict** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `module`/`moduleResolution` `NodeNext`). Named exports only, no default exports (config files that a tool requires to export default are the exception). Small files with one responsibility. Comments say why, not what.
- **No invented values.** Every color, dimension and text style comes from `packages/tokens/figma/figma-export.json` (the Figma snapshot). If something seems missing, report it; never add a value.
- **No hex color outside `packages/tokens`** (source JSON, the Figma snapshot and generated `dist/`) and the raw Figma SVG exports in `packages/assets/src/figma/`. No `@apply`, no `!important`, no Tailwind arbitrary values, no `dark:` variant.
- **Generated files are never edited by hand.** Each has a header comment saying it is generated and from what.
- **Scripts:** TypeScript files run with `tsx`.
- **No network at test time** except what `pnpm install` fetched.

## Architecture

```
domestik-design/
├── package.json                # private root, scripts, devDependencies, packageManager, engines
├── pnpm-workspace.yaml         # packages/*, examples/*
├── .nvmrc  .editorconfig  .gitignore  .prettierrc.json  .prettierignore
├── eslint.config.js  stylelint.config.js  knip.json  commitlint.config.js  vitest.config.ts
├── tsconfig.base.json  tsconfig.json
├── LICENSE (Apache-2.0, exists)  LICENSE-BRAND
├── AGENTS.md  README.md  docs/figma-sync.md
├── release-please-config.json  .release-please-manifest.json  renovate.json
├── .github/workflows/ci.yml  .github/workflows/release.yml
├── packages/tokens/
│   ├── figma/figma-export.json         # Figma snapshot (input of the conformance test)
│   ├── tokens/color.light.json  color.dark.json  dimension.json  typography.json   # DTCG source of truth
│   ├── src/  (dtcg loader + validator, generator, contrast)          scripts/generate.ts
│   ├── test/
│   └── dist/theme.css  dist/index.js  dist/index.d.ts                 # generated, committed
├── packages/assets/
│   ├── src/figma/*.svg                  # raw Figma exports (input)
│   ├── scripts/build.ts  src/ (svgo config, ico packer, fonts css)
│   ├── test/
│   ├── LICENSE-BRAND  (copy)            # brand, all rights reserved
│   └── dist/                            # built at prepack and in CI, git-ignored
└── examples/tailwind/                   # private, compiled and linted in CI
```

## Rulings already made (do not reopen; the controller records them in DOM-77)

1. **Generator: a short TypeScript script, not Style Dictionary 5.8.1.** The outputs (`@theme` with namespace resets, a dark block keyed on `[data-theme]` and `prefers-color-scheme`, a token-name types file) are all custom formats in Style Dictionary too. With ~65 tokens, the script stays under ~200 lines, has no transitive dependencies and is tested directly.
2. **Tokens `dist/` is committed**, and CI regenerates it and fails on any diff. Text output is deterministic. **Assets `dist/` is built** (`prepack` and CI) and git-ignored, because PNG/ICO bytes depend on the libvips build. CI checks the assets by building them and testing the result.
3. **DTCG format 2025.10:** color `$value` = `{ "colorSpace": "srgb", "components": [r, g, b], "hex": "#rrggbb" }` with components in 0..1. Dimension `$value` = `{ "value": n, "unit": "px" }`. Modes are separate files (`color.light.json`, `color.dark.json`) with identical token paths. Figma origin goes in `$extensions["io.domestik.figma"]` = `{ "collection": "...", "variable": "Group/name", "scopes": [...] }` (scopes omitted for text styles).
4. **Units:** DTCG keeps Figma px. The generator emits `rem` (px / 16) for spacing, container sizes and font sizes. It emits `px` for radii, letter-spacing and focus-ring. Line height is unitless: the DTCG typography `lineHeight` number = Figma line-height px / font-size px, written in the JSON with up to 4 decimals. The CSS emits that same number.
5. **Figma float32 noise:** letter-spacing such as `-0.4000000059604645` is stored rounded to 2 decimals (`-0.4`). The snapshot already holds the rounded values.
6. **Font stacks:** Figma names only the family. The DTCG `fontFamily` arrays are exactly `["Inter", "ui-sans-serif", "system-ui", "sans-serif"]` and `["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"]`.
7. **Tailwind namespaces.** Raw palettes are never exposed. The default Tailwind scales that overlap with Figma tokens are reset, so only Figma tokens produce utilities:
   - colors: `--color-<name>` for all 33 Figma color variables, named by the part after the slash (`surface`, `on-surface`, `brand-yellow`, `sidebar-muted`…);
   - spacing: `--spacing-xs … --spacing-3xl` plus `--spacing-target-min`, `--spacing-target-compact` (usable by `size-*`, `min-h-*`, `h-*`, `w-*`);
   - container sizes: `--container-sidebar-width`, `--container-content-max` (`w-sidebar-width`, `max-w-content-max`);
   - radius: `--radius-sm|md|card|full`;
   - focus ring: `Taille/focus-ring` → `--default-ring-width: 2px`;
   - fonts: `--font-sans`, `--font-mono`;
   - text styles: `--text-<style>` with `--text-<style>--line-height`, `--text-<style>--letter-spacing`, `--text-<style>--font-weight`. Style names are the part after the slash: `display-lg`, `display-lg-mobile`, `headline-lg`, `headline-md`, `title-md`, `body-md`, `body-sm`, `label-lg`, `label-md`, `label-sm`, `mono-lg`, `mono-md`, `mono-sm`. The `mono-*` styles need `font-mono` next to them; that is documented, not hidden.
   - resets at the top of the `@theme` block: `--color-*`, `--spacing-*` and the base `--spacing` multiplier (so `p-4`, `p-13` stop existing), `--radius-*`, `--text-*`, `--font-*` (families only: `font-bold` etc. must keep working; verify, and re-declare nothing if Tailwind keeps weights separately), `--leading-*`, `--tracking-*`, `--container-*`, `--shadow-*`, `--inset-shadow-*`, `--drop-shadow-*`, `--text-shadow-*` (Figma has no shadow tokens). Breakpoints, font weights, easing, animation, blur and aspect stay Tailwind defaults.
   - `@theme static`, so every token variable is always emitted. DOM-72 maps Starlight's `--sl-*` variables onto them in plain CSS.
8. **Dark mode:** `theme.css` holds the light values in `@theme`, then `@layer base` with three blocks: `:root { color-scheme: light; }`; `[data-theme="dark"] { color-scheme: dark; --color-…: <dark>; }` with all 33 colors; and `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { same declarations } }`. `data-theme="light"` forces light. The `dark:` variant is banned by lint: the tokens switch instead.
9. **Contrast:** WCAG 2.x relative luminance, implemented in `packages/tokens/src/contrast.ts` (no dependency). AA = 4.5 for text pairs and 3.0 for non-text pairs. `outline-variant` is a decorative divider (WCAG 1.4.11 exempts it) and is not tested against surfaces. That exemption is written in the test as a comment.
10. **Favicons:** `favicon.svg` = optimized mark. `favicon.ico` packs 16, 32 and 48 px PNGs with a ~30-line ICO writer (no dependency). PNGs: `favicon-32.png`, `icon-192.png`, `icon-512.png` render the mark with its transparent rounded corners. `apple-touch-icon.png` (180) renders the mark over a full `#facc15` background (brand-yellow), because iOS fills transparency with black and applies its own rounded mask.
11. **Fonts** come from `@fontsource-variable/inter` and `@fontsource-variable/jetbrains-mono` (devDependencies): the `latin` and `latin-ext` subsets, upright (`normal`) style, variable weight axis. The build copies their woff2 files and generates `fonts.css` with `font-family: "Inter"` / `"JetBrains Mono"`, the weight range of the variable file, `font-display: swap`, and the `unicode-range` taken from the fontsource CSS. Each family's OFL license file is copied next to its woff2 files.
12. **Shared Tailwind lint:** `eslint-plugin-better-tailwindcss` rules, all `error`: `no-unknown-classes`, `no-restricted-classes` (patterns: arbitrary values `\[`, important modifier `^!|!$`, `^dark:`), `no-duplicate-classes`, `no-conflicting-classes`, `no-deprecated-classes`, `enforce-canonical-classes` if available in 4.12.0. The `entryPoint` is the example's CSS. HTML is parsed with `@html-eslint/parser`.

---

## Task 1: Workspace, tooling and empty package skeletons

**Goal:** an empty but fully wired workspace. `pnpm lint`, `pnpm format:check`, `pnpm stylelint`, `pnpm knip`, `pnpm typecheck` and `pnpm test` all run and pass.

Create:

- `package.json` (root, `"private": true`, `"type": "module"`, `packageManager`, `engines`). Scripts: `lint` (eslint .), `format` / `format:check` (prettier --write / --check .), `stylelint` (stylelint "**/*.css"), `knip`, `typecheck` (tsc -b or tsc --noEmit per project), `test` (vitest run), `build` (pnpm -r --if-present build), `check:generated` (pnpm --filter @domestik-io/tokens check:generated).
- `pnpm-workspace.yaml` with `packages/*` and `examples/*`. If pnpm 12 asks for it, also set `onlyBuiltDependencies` for `sharp` and `@tailwindcss/oxide`.
- `.nvmrc`, `.editorconfig` (2 spaces, LF, final newline), add `dist/` handling to `.gitignore` (ignore `packages/assets/dist/` and `examples/*/dist/`, but NOT `packages/tokens/dist/`).
- `tsconfig.base.json` (Global Constraints options, `target` ES2024 or newer, `lib` matching, `skipLibCheck: true`), root `tsconfig.json` that typechecks scripts, tests and configs of all packages (project references or include globs, your choice; it must be simple).
- `eslint.config.js`: flat config, `typescript-eslint` `strictTypeChecked` + `stylisticTypeChecked` with `projectService`. Add a rule banning hex colors in TS string literals outside `packages/tokens` (`no-restricted-syntax` on `Literal[value=/#[0-9a-fA-F]{3,8}\b/]` and template elements). Ignore `**/dist/**`. The Tailwind HTML block comes in Task 6, not now.
- `.prettierrc.json` with `prettier-plugin-tailwindcss` (its `tailwindStylesheet` option is set in Task 6) and `.prettierignore` (`dist`, `pnpm-lock.yaml`, `CHANGELOG.md`).
- `stylelint.config.js`: `stylelint-config-standard`, plus `declaration-no-important: true`, `at-rule-disallowed-list: ["apply"]`, `color-no-hex: true`, and Tailwind at-rules allowed (`at-rule-no-unknown` / `at-rule-no-deprecated` adjusted for `theme`, `custom-variant`, `utility`, `source`, `plugin`, `config`, `reference`). `color-no-hex` is turned off only for `packages/tokens/**`. Generated `packages/tokens/dist/theme.css` IS linted (it is a published artifact).
- `knip.json` covering the workspaces (entries for scripts, tests and configs). It must pass with zero findings.
- `commitlint.config.js` extending `@commitlint/config-conventional`.
- `vitest.config.ts` at the root with `test.projects` = `packages/*`, `examples/*` (each package gets its own small `vitest.config.ts` when it has tests).
- `packages/tokens/package.json`: `@domestik-io/tokens`, `"version": "0.0.0"`, `"type": "module"`, `"license": "Apache-2.0"`, `repository` (`git+https://github.com/domestik-io/domestik-design.git`, `directory`), `publishConfig: { "access": "public", "provenance": true }`, `files: ["dist"]`, `sideEffects: ["*.css"]`, `engines`. No `exports` yet (Task 3).
- `packages/assets/package.json`: `@domestik-io/assets`, same fields, but `"license": "SEE LICENSE IN LICENSE-BRAND"` (Task 5 explains the OFL fonts in the README).
- `LICENSE-BRAND` at the root, in English. Content: the Domestik name, logo, monogram and wordmark are trademarks of their owner, all rights reserved. No license is granted to use, modify or redistribute them except to refer to Domestik and in Domestik's own products. Fonts bundled in `@domestik-io/assets` are under the SIL Open Font License 1.1 (see their files). The code is under Apache-2.0 (see LICENSE). Plain and short; do not invent a company name or address: say "the Domestik project owner".

Verify: `npx -y pnpm@12.29.0 install`, then each script above exits 0 (vitest: set `passWithNoTests: true` at the root config until Task 2). Commit `chore: set up pnpm workspace and lint, format and test tooling`.

## Task 2: DTCG token source, structure validator and Figma conformance test

**Goal:** `packages/tokens/tokens/*.json` holds every Figma variable and text style in DTCG 2025.10 format. Tests prove the structure is valid DTCG and that the tokens match the Figma snapshot exactly.

Inputs: copy `/private/tmp/claude-501/s/948266547884/scratchpad/figma/figma-export.json` to `packages/tokens/figma/figma-export.json` unchanged except for the `variableScopes` addition below. It is the only source of values.

Create the 4 DTCG files (rulings 3–6):

- `color.light.json` / `color.dark.json`: `{ "color": { "$type": "color", "<name>": { "$value": {colorSpace, components, hex}, "$extensions": { "io.domestik.figma": { "collection", "variable", "scopes" } } }, … } }` for all 33 variables. `<name>` = the part after `/`. Components = channel / 255 rounded to 4 decimals; `hex` lowercase. Scopes, read from Figma in the same session:
  - Surfaces/* : `["FRAME_FILL","SHAPE_FILL"]`; Texte/* : `["SHAPE_FILL","TEXT_FILL"]`; `outline`: `["STROKE_COLOR"]`; `outline-variant`: `["FRAME_FILL","SHAPE_FILL","STROKE_COLOR"]`;
  - `primary`, `secondary`, `success`, `warning`, `error`, `brand-yellow`: `["FRAME_FILL","SHAPE_FILL","TEXT_FILL","STROKE_COLOR"]`; every `on-*`, `sidebar-on-surface`, `sidebar-muted`: `["SHAPE_FILL","TEXT_FILL"]`; every `*-container`, `brand-navy`, `sidebar-surface`: `["FRAME_FILL","SHAPE_FILL"]`; `sidebar-border`: `["STROKE_COLOR"]`.
  - Because the scopes are not in the snapshot yet, ADD them to `figma-export.json` as a top-level `"variableScopes": { "<Group/name>": [...] }` covering colors and dimensions (dimension scopes: Espacement/* `["GAP"]`, Rayon/* `["CORNER_RADIUS"]`, Taille/* `["WIDTH_HEIGHT"]` except `Taille/focus-ring` `["STROKE_FLOAT"]`). They are identical in both color modes.
- `dimension.json`: groups `spacing` (`xs`…`3xl`), `radius` (`sm`, `md`, `card`, `full`), `size` (`sidebar-width`, `content-max`, `target-min`, `target-compact`, `focus-ring`), `$type: "dimension"`, px values, `$extensions` as above.
- `typography.json`: `font-family` group (`$type: "fontFamily"`, `sans`, `mono`, ruling 6), and a `text` group (`$type: "typography"`, 13 styles). Each style has `$description` from Figma, `$value` = `{ fontFamily: "{font-family.sans}" | "{font-family.mono}", fontSize: {value, unit:"px"}, fontWeight: number, letterSpacing: {value, unit:"px"}, lineHeight: number }`, and `$extensions["io.domestik.figma"] = { "style": "Titres/display-lg" }`.

Create `packages/tokens/src/`:

- `dtcg.ts`: types for the token shapes, `loadTokenFile(path)`, `flattenTokens(tree)` → list of `{ path: string[], type, value, extensions, description }` with `$type` inherited from groups, alias resolution (`{a.b}`) with cycle and missing-target errors.
- `validate.ts`: `validateTokenTree(tree)` returns a list of errors. Rules: every token has `$value` and a resolvable `$type` among `color | dimension | fontFamily | fontWeight | number | typography`; names do not start with `$` and contain no `{`, `}`, `.`; color values are srgb objects whose `hex` matches the components; dimension units are `px` or `rem`; typography values have the five properties, with the right sub-types; no unknown `$`-prefixed keys.

Tests (`packages/tokens/test/`, vitest):

- `dtcg-structure.test.ts`: each of the 4 files validates with zero errors. Light and dark have the same token paths. Negative cases on inline fixtures: a missing `$type`, a bad hex/components mismatch, a dangling alias, an alias cycle, a name containing `.`.
- `figma-conformance.test.ts`: for each Figma collection and variable in the snapshot, the DTCG token with that `$extensions.variable` exists, its value equals the snapshot (hex for colors, px for dimensions) and its scopes equal `variableScopes`. Every text style matches the snapshot on family, size, weight, letter-spacing and line-height (lineHeight × fontSize within 0.01 px of the snapshot). There are no DTCG tokens without a Figma origin, except the two `font-family` tokens.

Commit `feat(tokens): add DTCG token source from Figma with structure and conformance tests`.

## Task 3: Generator: theme.css, dark mode and token-name types

**Goal:** `pnpm --filter @domestik-io/tokens generate` writes `dist/theme.css`, `dist/index.js`, `dist/index.d.ts` from `tokens/*.json` (rulings 1, 2, 4, 7, 8). `check:generated` fails when `dist/` differs from what the source would produce.

- `src/css.ts`: pure function `renderThemeCss(tokens) => string`. Order: header comment (`/* Generated by @domestik-io/tokens from tokens/*.json. Do not edit: change Figma, then the JSON (see docs/figma-sync.md). */`), `@theme static { resets; colors (light); spacing; container; radius; --default-ring-width; fonts; text styles }`, then `@layer base { :root {color-scheme: light;} [data-theme="dark"] {…} @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {…} } }`. Tokens follow the order of the source JSON, one declaration per line, 2-space indent. Numbers are formatted without trailing zeros (`0.875rem`, not `0.8750rem`).
- `src/types.ts`: `renderTypes(tokens) => { js: string; dts: string }`. Exports `colorTokens`, `spacingTokens`, `containerTokens`, `radiusTokens`, `textStyleTokens`, `fontFamilyTokens` as `readonly` tuples of names (as Tailwind utilities name them: `"surface"`, `"xs"`, `"content-max"`…), and the types `ColorToken`, `SpacingToken`, `ContainerToken`, `RadiusToken`, `TextStyleToken`, `FontFamilyToken` derived from them.
- `scripts/generate.ts`: loads, validates (aborts on errors) and writes the three files. `--check` mode compares them with `dist/` and exits 1 with the list of stale files.
- `package.json`: scripts `generate`, `check:generated`. `exports`: `"./theme.css": "./dist/theme.css"`, `".": { "types": "./dist/index.d.ts", "default": "./dist/index.js" }`. `types` field.
- Run the generator and commit `dist/`. `dist/theme.css` must pass Stylelint (hex allowed in tokens) and stay out of Prettier (`.prettierignore`).

Tests:

- `theme-css.test.ts`: `expect(renderThemeCss(tokens)).toMatchFileSnapshot("../dist/theme.css")`, plus targeted assertions: `--color-surface: #f8f9fb` is in `@theme` and `#0f1424` is in both dark blocks; `--color-brand-yellow` is present; the dark block holds exactly 33 color declarations; `--spacing-*: initial` and `--color-*: initial` come first; `--text-body-md: 0.875rem` and `--text-body-md--line-height: 1.5714`; `--radius-full: 9999px`; no `--color-` names other than the 33.
- `types.test.ts`: `colorTokens` has 33 unique names, `textStyleTokens` has 13, and `dist/index.d.ts` equals `renderTypes(...).dts`.
- `generate-check.test.ts`: `check` mode returns ok against the committed `dist/`, and not ok on a modified temp copy. Use a temp dir and do not touch the real `dist/`.

Commit `feat(tokens): generate Tailwind v4 theme, dark mode and token types`.

## Task 4: WCAG contrast tests

**Goal:** `src/contrast.ts` (ruling 9) and `test/contrast.test.ts`.

- `contrastRatio(hexA, hexB): number`. Unit tests: `#000000`/`#ffffff` = 21, same color = 1, `#777777` on `#ffffff` ≈ 4.48 (2 decimals), order-independent.
- **Brand guideline pairs** come from `figma-export.json`, `brandGuidelines.contrastPairs`: an `expect: "pass"` pair is ≥ 4.5 and an `expect: "fail"` pair is < 4.5. That proves yellow on white fails.
- **Semantic text pairs (≥ 4.5) in both modes**, read from the DTCG files, never hard-coded hex:
  - `on-surface` and `on-surface-variant` on each of `surface`, `surface-container-low`, `surface-container`, `surface-container-high`;
  - `on-X` / `X` for `primary`, `primary-container`, `secondary`, `success`, `success-container`, `warning`, `warning-container`, `error`, `error-container`, `brand-yellow`;
  - `sidebar-on-surface` and `sidebar-muted` on `sidebar-surface`;
  - `primary`, `success`, `warning`, `error` used as text on `surface`.
- **Non-text (≥ 3.0) in both modes:** `outline` on `surface`.
- **Explicit forbidden pair:** in light mode, `brand-yellow` as text on `surface` and on `surface-container-low` is < 4.5.
- Use `it.each` with readable names (`light: on-surface on surface-container`). When a pair fails, the message prints both hex values and the ratio.

Commit `test(tokens): check WCAG AA contrast of brand and semantic pairs`.

## Task 5: @domestik-io/assets build: SVGs, favicons, fonts

**Goal:** `pnpm --filter @domestik-io/assets build` produces `dist/` (rulings 2, 10, 11). Tests check it.

Inputs: copy the 5 files from `/private/tmp/claude-501/s/948266547884/scratchpad/figma/svg/` into `packages/assets/src/figma/` unchanged (`mark.svg`, `logo-horizontal-color-on-light.svg`, `logo-horizontal-color-on-dark.svg`, `logo-horizontal-mono-navy.svg`, `logo-horizontal-mono-white.svg`). Exclude `src/figma/` from Prettier.

- `src/svgo.config.ts`: `preset-default` with `removeViewBox` disabled and `removeDimensions` NOT applied (width/height kept so the intrinsic size stays known), and plugins that remove the useless full-size `clipPath` wrapper if SVGO can do it safely. Otherwise keep it. Output must be deterministic.
- `src/ico.ts`: `packIco(pngs: { size: number; data: Buffer }[]): Buffer` (ICONDIR + ICONDIRENTRY + PNG payloads).
- `src/fonts.ts`: reads the fontsource packages' CSS for the latin and latin-ext `wght-normal` faces. Writes `fonts.css` (header comment, the `@font-face` rules from ruling 11, `src: url("./fonts/<file>.woff2") format("woff2")`) and returns the list of files to copy.
- `scripts/build.ts` cleans `dist/` then writes:
  - `dist/logo/logo-horizontal-color-on-light.svg` … (4), `dist/logo/mark.svg`;
  - `dist/favicon/favicon.svg`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` (rendered with sharp from the optimized mark at the target density);
  - `dist/fonts/*.woff2`, `dist/fonts/Inter-OFL.txt`, `dist/fonts/JetBrainsMono-OFL.txt`, `dist/fonts.css`.
- `package.json`: `build`, `prepack: "pnpm build"`. `files: ["dist", "LICENSE-BRAND"]`. `exports`: `"./fonts.css"`, `"./fonts/*"`, `"./logo/*"`, `"./favicon/*"`. Copy the root `LICENSE-BRAND` into `packages/assets/LICENSE-BRAND`; Task 8 adds a test that keeps the two copies identical.
- Short `packages/assets/README.md`: list of files, license split (brand: LICENSE-BRAND; fonts: OFL-1.1, files in `dist/fonts`), usage of `fonts.css` and favicons `<link>` tags.

Tests (`packages/assets/test/`, run the build once in a vitest `globalSetup`):

- logos: each output parses as XML, keeps `viewBox` and width/height of its source (203×44 and 28×28), is smaller than its source, and every `fill`/`stroke` color belongs to `{#facc15, #0b1020, #f1f0f7, #fff, white, none}` (case-insensitive). Each of the 4 variants keeps its Figma color triple (square, D, wordmark).
- favicons: sharp metadata gives the exact sizes (32, 180, 192, 512). `apple-touch-icon.png` has no alpha in its corners. The ICO header lists 16, 32 and 48.
- fonts: every `url()` in `fonts.css` points to an existing file. The families are exactly `Inter` and `JetBrains Mono`. Both OFL files exist and contain "SIL Open Font License".
- package: the `pnpm pack --dry-run --json` file list (or `npm pack --dry-run --json`) contains `LICENSE-BRAND`, `dist/fonts.css` and `dist/favicon/favicon.ico`, and no `src/`.

Commit `feat(assets): build optimized logos, favicons and self-hosted fonts`.

## Task 6: examples/tailwind: Tailwind v4 consumer, class lint

**Goal:** prove in CI that the tokens work in Tailwind v4.3.5 and that the lint rejects off-system classes (ruling 12).

- `examples/tailwind/package.json` (private, `@domestik-io/example-tailwind`): dependencies `@domestik-io/tokens: workspace:*`, `@domestik-io/assets: workspace:*`, `tailwindcss`, `@tailwindcss/cli`. Scripts: `build` (tailwindcss -i src/input.css -o dist/output.css). Lint is covered by the root ESLint.
- `src/input.css`: `@import "tailwindcss"; @import "@domestik-io/tokens/theme.css"; @import "@domestik-io/assets/fonts.css";` and nothing else.
- `src/index.html`: a minimal page using `bg-surface text-on-surface font-sans text-body-md`, a card `bg-surface-container-low rounded-card p-lg gap-md`, a button `bg-brand-yellow text-on-brand-yellow text-label-lg rounded-md min-h-target-min px-lg`, a code line `font-mono text-mono-md`, a container `max-w-content-max`, a sidebar `w-sidebar-width bg-sidebar-surface text-sidebar-on-surface`, a `focus-visible:ring` element, and `<html data-theme="light">` with a comment saying to switch it to `dark`. Classes sorted by the Prettier plugin.
- Root `eslint.config.js`: add the `**/*.html` block (`@html-eslint/parser` + `eslint-plugin-better-tailwindcss` rules, `settings["better-tailwindcss"].entryPoint = "examples/tailwind/src/input.css"`). Set the Prettier option `tailwindStylesheet` to the same file. Add `@html-eslint/parser` (current version, check with `npm view`).
- `test/fixtures/forbidden.html` (ignored by the normal lint run): one element per forbidden class: `bg-[#ff0000]`, `p-[13px]`, `rounded-[3px]`, `text-[15px]`, `p-4`, `bg-red-500`, `text-sm`, `shadow-md`, `dark:bg-surface`, `!p-lg`, `bg-sky`.
- `test/tailwind-build.test.ts`: runs the build once (`node:child_process`). The output CSS contains rules for `.bg-surface`, `.text-on-surface`, `.bg-brand-yellow`, `.text-on-brand-yellow`, `.rounded-card`, `.p-lg`, `.max-w-content-max`, `.w-sidebar-width`, `.min-h-target-min`, `.text-body-md`, `.font-mono`, the `[data-theme="dark"]` block and the `prefers-color-scheme: dark` block. It contains no rule for `.p-4`, `.bg-red-500` or `.text-sm` (check this by building a second time from a temp CSS file next to `input.css` that adds `@source inline("p-4 bg-red-500 text-sm")`).
- `test/class-lint.test.ts`: runs ESLint's Node API on `forbidden.html` with the repo config. Each forbidden class produces at least one error, matched by class name in the messages. Running it on `src/index.html` gives zero problems.
- `.gitignore` covers `examples/tailwind/dist/`.

Commit `feat(example): add Tailwind v4 consumer proving tokens and class lint`.

## Task 7: CI, release-please, npm publish, Renovate

Check the current major versions with `npm view`/`gh api` before writing: `actions/checkout`, `actions/setup-node`, `pnpm/action-setup`, `googleapis/release-please-action`, `amannn/action-semantic-pull-request`. Pin every action to a full commit SHA with a `# vX.Y.Z` comment (`gh api repos/<owner>/<repo>/git/ref/tags/<tag>`, dereference annotated tags).

- `.github/workflows/ci.yml` on `pull_request` and `push` to `main`, `permissions: contents: read`, `concurrency` cancelling stale runs. One job `ci`: checkout, pnpm/action-setup (reads `packageManager`), setup-node (`node-version-file: .nvmrc`, `cache: pnpm`), `pnpm install --frozen-lockfile`, `pnpm build` (assets, then example), `pnpm check:generated`, `pnpm lint`, `pnpm format:check`, `pnpm stylelint`, `pnpm knip`, `pnpm typecheck`, `pnpm test`. A second job `pr-title`, on pull_request only, checks the PR title against Conventional Commits (squash merges use it as the commit).
- `release-please-config.json`: `release-type: node`, packages `packages/tokens` (component `tokens`) and `packages/assets` (component `assets`), `include-component-in-tag: true`, `separate-pull-requests: true`, `bump-minor-pre-major: true`. `.release-please-manifest.json` with both at `0.0.0`.
- `.github/workflows/release.yml` on push to `main`: job `release-please` (permissions `contents: write`, `pull-requests: write`) outputs `releases_created` and `paths_released`. Job `publish` runs if `releases_created`, with `permissions: contents: read, id-token: write`. It checks out, sets up pnpm and Node with `registry-url: https://registry.npmjs.org`, installs, builds, then for each released path runs `pnpm publish --access public --no-git-checks` from that directory, with `NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}` (provenance via `publishConfig`).
- `renovate.json`: `config:recommended`, `helpers:pinGitHubActionDigests`, `:semanticCommits`, `rangeStrategy: "bump"`. Group: tailwind packages together, eslint stack together. Track `.nvmrc` and `packageManager`.

Verify with `actionlint` if installed; else say so. Commit `ci: add CI, release-please, npm publish and Renovate`.

## Task 8: AGENTS.md, README, Figma sync procedure

- `AGENTS.md` (English, written to be copied as-is into docs-site and the console). Sections: Scope; Standards, as a table rule → how CI enforces it → where (Tailwind v4 CSS-first, no arbitrary values / no hex outside tokens / no `@apply` / no `!important` / no `dark:`, sorted classes, no duplicates: one token definition, generated outputs, repeated class lists become components; TypeScript strict + ESM, Node LTS pinned, pnpm, ESLint flat + typescript-eslint strict, Prettier, Stylelint, knip, Conventional Commits; readability rules; accessibility: WCAG AA contrast test, yellow never as text on light); Tokens (the utility names that exist, `font-mono` next to `text-mono-*`, dark mode via `data-theme`, no new token without Figma); Assets (logo rules from the brand guidelines: clear space, minimum sizes, four versions only, no distortion/recolor/effects/rotation); a "Copying these standards into another repo" section listing the exact config files to copy (eslint, stylelint, prettier, knip, commitlint, the Tailwind lint block with its `entryPoint` changed).
- `README.md`: what the two packages are, install (`pnpm add @domestik-io/tokens @domestik-io/assets`), usage with Tailwind v4 (the 3 imports and a class example, `data-theme`), the rule "never create a token outside Figma: change Figma, then run the sync (docs/figma-sync.md)", development commands, licenses (Apache-2.0 code, LICENSE-BRAND brand, OFL fonts).
- `docs/figma-sync.md`: the conformance control, step by step. Claude, with the Figma MCP, re-reads the variables and text styles of file `1LD0yIIDsxvJyGgaIKRkrI` (read-only Plugin API calls: `getLocalVariableCollectionsAsync`, `getLocalTextStylesAsync`), rewrites `figma/figma-export.json`, updates `tokens/*.json`, runs `pnpm --filter @domestik-io/tokens generate` and the tests, and opens a PR. The conformance test is the check. Explain why: the Figma Variables REST API needs an Enterprise plan.
- Test `packages/assets/test/license.test.ts`: the root `LICENSE-BRAND` and `packages/assets/LICENSE-BRAND` are byte-identical.
- Docs pass Prettier.

Commit `docs: add AGENTS.md standards, README and Figma sync procedure`.
