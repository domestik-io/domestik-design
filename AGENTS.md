# AGENTS.md

Standards for Domestik front-end code and design. Read this before you write code, CSS or markup. Humans and AI agents follow the same rules, and CI enforces them.

This file is written to be copied as-is into other Domestik repos (docs-site, console). Repo-specific notes live in the last section.

## Scope

- Applies to every Domestik front-end: documentation site, console, examples.
- Design decisions come from Figma. Code never invents a color, size or text style.
- Tools are listed with their pinned versions in `package.json`. Do not loosen them.

## Standards

Each rule is checked by a tool. A rule with no check is a review rule.

| Rule                                                                    | How CI enforces it                                                                                                       | Where                                     |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Tailwind v4, CSS-first: the theme lives in CSS (`@theme`), no JS config | Stylelint disallows `@config`, the only way Tailwind v4 loads a JS config                                                | `stylelint.config.js`                     |
| No arbitrary values (`p-[13px]`, `bg-[#fff]`)                           | ESLint `better-tailwindcss/no-restricted-classes`                                                                        | `eslint.config.js`                        |
| No hex color outside the token source                                   | ESLint `no-restricted-syntax` (TS and JS), Stylelint `color-no-hex` (CSS)                                                | `eslint.config.js`, `stylelint.config.js` |
| No `@apply`                                                             | Stylelint `at-rule-disallowed-list`                                                                                      | `stylelint.config.js`                     |
| No `!important`, no `!` modifier                                        | Stylelint `declaration-no-important`, ESLint `no-restricted-classes`                                                     | `stylelint.config.js`, `eslint.config.js` |
| No `dark:` variant: the tokens switch with the theme                    | ESLint `no-restricted-classes`                                                                                           | `eslint.config.js`                        |
| Only Figma tokens make utilities (no `p-4`, `text-sm`, `bg-red-500`)    | Theme resets plus ESLint `no-unknown-classes`                                                                            | `theme.css`, `eslint.config.js`           |
| Classes are sorted                                                      | Prettier with `prettier-plugin-tailwindcss`                                                                              | `.prettierrc.json`                        |
| No duplicate or conflicting classes, no deprecated classes              | ESLint `no-duplicate-classes`, `no-conflicting-classes`, `no-deprecated-classes`                                         | `eslint.config.js`                        |
| Canonical class form                                                    | ESLint `enforce-canonical-classes`                                                                                       | `eslint.config.js`                        |
| One definition per token                                                | Generated outputs: the tokens `dist/` is rebuilt from the JSON and CI fails on any diff                                  | `check:generated` script                  |
| Repeated class lists become components                                  | Review rule. Three or more copies of the same list: extract a component                                                  | review                                    |
| TypeScript strict, ESM only                                             | `tsc --noEmit` with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`                                   | `tsconfig.base.json`                      |
| Named exports only, no default exports                                  | ESLint `no-restricted-exports`. Tool config files (`*.config.js`, `*.config.ts`) are exempt                              | `eslint.config.js`                        |
| Node LTS pinned, pnpm pinned                                            | `.nvmrc`, `engines.node`, `packageManager`                                                                               | `.nvmrc`, `package.json`                  |
| ESLint flat config, typescript-eslint strict                            | `strictTypeChecked` and `stylisticTypeChecked`                                                                           | `eslint.config.js`                        |
| Prettier formatting                                                     | `prettier --check .`                                                                                                     | `.prettierrc.json`                        |
| Stylelint on all CSS                                                    | `stylelint-config-standard` plus the rules above                                                                         | `stylelint.config.js`                     |
| No dead code, no unused dependency                                      | `knip`                                                                                                                   | `knip.json`                               |
| Conventional Commits                                                    | `commitlint` on the PR title (squash merge uses it as the commit message)                                                | `commitlint.config.js`                    |
| Accessibility: WCAG AA contrast                                         | Contrast test in `@domestik-io/tokens`: text pairs reach 4.5:1 and `outline` on `surface` reaches 3:1, in light and dark | the tokens package tests                  |
| Yellow is never text on a light background                              | Review rule, not enforced by CI. The contrast test only documents why: yellow on light fails AA, navy on yellow passes   | review, the tokens package tests          |

The Tailwind class rules apply to the file types listed in the `files` glob of the Tailwind ESLint block. In the design repo that is HTML only. Each app sets its own globs (see the copy section).

Readability rules, checked in review:

- Small files. One responsibility per file.
- Short functions with clear names. Names say what a thing is.
- Comments say why, not what.
- No clever tricks. Prefer the boring version.
- No magic values. A number or a color has a name or a token.

## Tokens

Tokens come from the Figma file. The package `@domestik-io/tokens` turns them into a Tailwind v4 theme.

Sources of truth. Do not copy values or name lists into docs or code:

- `@domestik-io/tokens/theme.css` holds the values.
- `@domestik-io/tokens` exports the names: `colorTokens`, `spacingTokens`, `containerTokens`, `radiusTokens`, `textStyleTokens`, `fontFamilyTokens`, and the types `ColorToken`, `SpacingToken`, `ContainerToken`, `RadiusToken`, `TextStyleToken`, `FontFamilyToken`.

The default Tailwind scales are reset. Only the tokens make utilities. `p-4`, `text-sm`, `bg-red-500` and `shadow-md` do not exist. The lint reports them as unknown classes.

### Naming and usage

- Colors: `--color-<name>` gives `bg-<name>`, `text-<name>`, `border-<name>`, `ring-<name>` and the other color utilities. Each role has an `on-` partner for the content on it. Pair them: `bg-primary text-on-primary`.
- Spacing tokens work with `p-`, `m-`, `gap-`, `size-`, `w-`, `h-`, `min-h-` and the other spacing utilities. The `target-*` spacing tokens are minimum sizes of touch targets: use `min-h-target-min` on buttons and inputs. The `icon-*` spacing tokens are icon sizes: use `size-icon-sm`, `size-icon-md` or `size-icon-lg` (the 28 px logo mark in the docs header).
- Container tokens give `w-sidebar-width`, `max-w-content-max` and `w-search-width`.
- Radius tokens give `rounded-<name>`.
- The focus ring: use `focus-visible:ring` on every interactive element, and pick the color with `ring-<color>`.
- Text styles give `text-<style>`. Each one sets size, line height, letter spacing and weight together. Do not add `leading-*`, `tracking-*` or another size next to it.
- `text-brand-xl` and `text-brand-lg` are the brand display headings (Inter Extra Bold, line height 105%): brand titles, covers and key figures on editorial pages. Use the `headline-*` and `title-*` styles for the headings of an app screen.
- `text-mono-*` sets the size only. Always add `font-mono` next to it: `font-mono text-mono-md`.
- `font-sans` (Inter) and `font-mono` (JetBrains Mono) are the families. Font weights (`font-bold`) and the Tailwind defaults for breakpoints, easing, animation, blur and aspect ratio still work.
- `outline-variant` is a decorative divider with a low contrast. Never use it as the only boundary of a control. Use `outline` for that.

### Dark mode

Set `data-theme="dark"` or `data-theme="light"` on `<html>`. With no attribute, the theme follows `prefers-color-scheme`. The attribute only works on `<html>`: a nested `data-theme="light"` inside a dark subtree has no effect.

The dark overrides are unlayered on purpose, so they win whatever layer order the app declares. Do not override `--color-*` from a layer.

The tokens switch their values. Components do not change. Never write `dark:`: the lint forbids it.

### What does not exist, and the rule

Figma has no token for these, so the code has none either:

- shadows (`shadow-*`)
- numeric spacing (`p-4`, and also `p-0`, `m-0`, `inset-0`: no number works). `p-px`, `w-full` and fractions (`w-1/2`) remain
- default text sizes (`text-sm`)

The rule: never add a token in code. Create the token in Figma first, then sync it. See `docs/figma-sync.md` in the design repo.

## Assets

`@domestik-io/assets` ships the logos, favicons and fonts.

- Fonts: `@import "@domestik-io/assets/fonts.css";`. Inter and JetBrains Mono, self-hosted, variable weight. With the Tailwind CLI, copy `@domestik-io/assets/fonts/*` next to the output CSS: the CLI does not rewrite `url()`. Vite and Astro (`@tailwindcss/vite`) rewrite and bundle the fonts automatically.
- Logos: `@domestik-io/assets/logo/*`. Favicons: `@domestik-io/assets/favicon/*`.
- Never redraw, trace or re-export a logo. Use the files from the package.

Logo rules, from the Figma brand guidelines:

- Clear space: half the monogram height on all sides.
- Minimum size: 120 px wide on screen for the full logo, 16 px for the monogram. In print: 30 mm and 6 mm.
- Four versions only: color on light, color on dark, mono navy, mono white.
- Do not distort, recolor, add effects (shadow, gradient, outline) or rotate.
- The monogram always sits on its rounded yellow square: app icon, favicon, social avatar, collapsed sidebar.

Color rules from the brand guidelines:

- Yellow is rare: one yellow element per screen or page.
- Proportions: 60% light (white and surface), 30% navy, 10% yellow.
- Never type a color code by hand: every value is a variable of the Figma color collection.
- Yellow is never text on a light background.
- On yellow, text is navy (`text-on-brand-yellow`).
- On navy, text is off-white and yellow is for the one highlighted word or figure.

Typography rules from the brand guidelines:

- Body text: Inter Regular or Medium, at most 70 characters per line.
- JetBrains Mono is for code, commands, resource names, URLs and identifiers. Never for headings.

## Copying these standards into another repo

Copy these files from the design repo, then change what is listed.

| File                   | What to change or drop                                                                                                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AGENTS.md`            | Add repo-specific notes in the last section only                                                                                                                                                            |
| `eslint.config.js`     | Drop the fixture entry in `ignores` and the `packages/tokens/**` hex override. Set `tsconfigRootDir`. Adapt the Tailwind block: `files`, `cwd`, `entryPoint`, parser (see below)                            |
| `stylelint.config.js`  | Drop the override for `examples/tailwind/src/input.css`, the two `packages/tokens` overrides and the `ignoreFiles` entry `!packages/tokens/dist/**`. They only belong in the design repo. Keep `**/dist/**` |
| `.prettierrc.json`     | `tailwindStylesheet`: the path of the app CSS                                                                                                                                                               |
| `.prettierignore`      | The paths of generated files                                                                                                                                                                                |
| `knip.json`            | The workspaces of the repo                                                                                                                                                                                  |
| `commitlint.config.js` | Nothing                                                                                                                                                                                                     |
| `tsconfig.base.json`   | Nothing                                                                                                                                                                                                     |
| `.nvmrc`               | Nothing. Keep the same Node version                                                                                                                                                                         |
| `package.json`         | Copy `packageManager`, `engines` and the scripts                                                                                                                                                            |
| `.github/workflows`    | Copy `ci.yml`. Keep the actions pinned by digest. Drop the steps of tools you do not use                                                                                                                    |

Install these devDependencies (pin the same versions as the design repo): `eslint`, `typescript-eslint`, `typescript`, `eslint-plugin-better-tailwindcss`, `prettier`, `prettier-plugin-tailwindcss`, `stylelint`, `stylelint-config-standard`, `knip`, `@commitlint/cli`, `@commitlint/config-conventional`, `vitest`, `tsx`, `@types/node`, and the parser of your file type (see below).

Install `@domestik-io/tokens` and `@domestik-io/assets` in the app. Import them in the app CSS:

```css
@import "tailwindcss";
@import "@domestik-io/tokens/theme.css";
@import "@domestik-io/assets/fonts.css";
```

### The Tailwind ESLint block

`eslint-plugin-better-tailwindcss` needs two settings:

- `cwd`: the workspace directory where `tailwindcss` is installed.
- `entryPoint`: the app CSS that imports `tailwindcss` and `@domestik-io/tokens/theme.css`. The path is relative to `cwd`.

`cwd` resolves against the working directory of ESLint. Run ESLint from the repo root. Configure editor integrations the same way.

In docs-site or the console, copy the whole block and change four things:

1. `files`: the markup files of that app, for example `**/*.astro` or `**/*.{jsx,tsx}`. The class rules only check the files this glob matches.
2. `cwd`: the app directory.
3. `entryPoint`: the app CSS.
4. The parser, in place of `@html-eslint/parser`: `astro-eslint-parser` for Astro, or the TypeScript parser (`typescript-eslint`) for JSX and TSX.

Keep the rules as they are. Do not turn one off to make a file pass.

## Repo-specific notes (domestik-design)

- Layout: `packages/tokens` (generator and theme), `packages/assets` (logos, favicons, fonts), `examples/tailwind` (a consumer that CI compiles and lints).
- Source of truth: `packages/tokens/figma/figma-export.json` is the Figma snapshot. `packages/tokens/tokens/*.json` are the DTCG tokens. `dist/theme.css`, `dist/index.js` and `dist/index.d.ts` are generated and committed. Never edit them by hand.
- Change a token: change Figma, then follow `docs/figma-sync.md`. The conformance test compares the JSON with the snapshot.
- `packages/assets/dist/` is built (`pnpm build`) and git-ignored. PNG and ICO bytes depend on the libvips build.
- No hex color outside `packages/tokens` and the raw Figma exports in `packages/assets/src/figma/`.
- TypeScript is pinned to 6.0.3, because typescript-eslint 8.76.0 accepts `<6.1.0`. Renovate will propose 7 once typescript-eslint supports it.
- Releases: release-please opens a single release PR for both packages, with one tag and one CHANGELOG per package. Title PRs with Conventional Commits. Use `feat:` when the PR contains a feature.
