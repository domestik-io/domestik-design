# AGENTS.md

Standards for Domestik front-end code and design. Read this before you write code, CSS or markup. Humans and AI agents follow the same rules, and CI enforces them.

This file is written to be copied as-is into other Domestik repos (docs-site, console). Repo-specific notes live in the last section.

## Scope

- Applies to every Domestik front-end: documentation site, console, examples.
- Design decisions come from Figma. Code never invents a color, size or text style.
- Tools are listed with their pinned versions in `package.json`. Do not loosen them.

## Standards

Each rule is checked by a tool. A rule with no check is a review rule.

| Rule                                                                    | How CI enforces it                                                                              | Where                                     |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Tailwind v4, CSS-first: the theme lives in CSS (`@theme`), no JS config | Tokens come from `@domestik-io/tokens/theme.css`; the class lint and the build resolve it       | `theme.css`                               |
| No arbitrary values (`p-[13px]`, `bg-[#fff]`)                           | ESLint `better-tailwindcss/no-restricted-classes`                                               | `eslint.config.js`                        |
| No hex color outside the token source                                   | ESLint `no-restricted-syntax` (TS and JS), Stylelint `color-no-hex` (CSS)                       | `eslint.config.js`, `stylelint.config.js` |
| No `@apply`                                                             | Stylelint `at-rule-disallowed-list`                                                             | `stylelint.config.js`                     |
| No `!important`, no `!` modifier                                        | Stylelint `declaration-no-important`, ESLint `no-restricted-classes`                            | `stylelint.config.js`, `eslint.config.js` |
| No `dark:` variant: the tokens switch with the theme                    | ESLint `no-restricted-classes`                                                                  | `eslint.config.js`                        |
| Only Figma tokens make utilities (no `p-4`, `text-sm`, `bg-red-500`)    | Theme resets plus ESLint `no-unknown-classes`                                                   | `theme.css`, `eslint.config.js`           |
| Classes are sorted                                                      | Prettier with `prettier-plugin-tailwindcss`                                                     | `.prettierrc.json`                        |
| No duplicate or conflicting classes, no deprecated classes              | ESLint `no-duplicate-classes`, `no-conflicting-classes`, `no-deprecated-classes`                | `eslint.config.js`                        |
| Canonical class form                                                    | ESLint `enforce-canonical-classes`                                                              | `eslint.config.js`                        |
| One definition per token                                                | Generated outputs: `dist/` is rebuilt from the JSON and CI fails on any diff                    | `pnpm check:generated`                    |
| Repeated class lists become components                                  | Review rule. Three or more copies of the same list: extract a component                         | review                                    |
| TypeScript strict, ESM only                                             | `tsc --noEmit` with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`          | `tsconfig.base.json`                      |
| Named exports only, no default exports                                  | Review rule. Config files that a tool requires to export default are the exception              | review                                    |
| Node LTS pinned, pnpm pinned                                            | `.nvmrc`, `engines.node`, `packageManager`                                                      | `.nvmrc`, `package.json`                  |
| ESLint flat config, typescript-eslint strict                            | `strictTypeChecked` and `stylisticTypeChecked`                                                  | `eslint.config.js`                        |
| Prettier formatting                                                     | `prettier --check .`                                                                            | `.prettierrc.json`                        |
| Stylelint on all CSS                                                    | `stylelint-config-standard` plus the rules above                                                | `stylelint.config.js`                     |
| No dead code, no unused dependency                                      | `knip`                                                                                          | `knip.json`                               |
| Conventional Commits                                                    | `commitlint` on the PR title (squash merge uses it as the commit message)                       | `commitlint.config.js`                    |
| Accessibility: WCAG AA contrast                                         | Contrast test: text pairs reach 4.5:1 and `outline` on `surface` reaches 3:1, in light and dark | `packages/tokens/test/contrast.test.ts`   |
| Yellow is never text on a light background                              | Contrast test on the brand pairs: yellow on light fails AA, navy on yellow passes               | `packages/tokens/test/contrast.test.ts`   |

Readability rules, checked in review:

- Small files. One responsibility per file.
- Short functions with clear names. Names say what a thing is.
- Comments say why, not what.
- No clever tricks. Prefer the boring version.
- No magic values. A number or a color has a name or a token.

## Tokens

Tokens come from the Figma file. The package `@domestik-io/tokens` turns them into a Tailwind v4 theme.

The default Tailwind scales are reset. Only the tokens below make utilities. `p-4`, `text-sm`, `bg-red-500` and `shadow-md` do not exist. The lint reports them as unknown classes.

### Color

33 color tokens. Use them with any color utility: `bg-`, `text-`, `border-`, `ring-`, `outline-`, `fill-`, `stroke-`, `divide-`.

- Surfaces: `surface`, `surface-container-low`, `surface-container`, `surface-container-high`
- Content: `on-surface`, `on-surface-variant`
- Outline: `outline`, `outline-variant`
- Primary: `primary`, `on-primary`, `primary-container`, `on-primary-container`
- Secondary: `secondary`, `on-secondary`
- Success: `success`, `on-success`, `success-container`, `on-success-container`
- Warning: `warning`, `on-warning`, `warning-container`, `on-warning-container`
- Error: `error`, `on-error`, `error-container`, `on-error-container`
- Brand: `brand-navy`, `brand-yellow`, `on-brand-yellow`
- Sidebar: `sidebar-surface`, `sidebar-on-surface`, `sidebar-muted`, `sidebar-border`

Pair a background with its `on-` token for text. Example: `bg-primary text-on-primary`.

`outline-variant` is a decorative divider. Its contrast on `surface` is 1.2:1. Never use it as the only boundary of an input. Use `outline` for that.

### Spacing and sizes

Spacing tokens work with `p-`, `m-`, `gap-`, `space-`, `size-`, `w-`, `h-`, `min-h-`, `min-w-` and the other spacing utilities.

- `xs` (4px), `sm` (8px), `md` (12px), `lg` (16px), `xl` (24px), `2xl` (32px), `3xl` (48px)
- `target-min` (44px) and `target-compact` (36px): minimum sizes of a touch target. Use `min-h-target-min` on buttons and inputs.
- Container sizes: `w-sidebar-width` (256px), `max-w-content-max` (1184px).

Numeric spacing (`p-4`, `gap-6`) does not exist.

### Radius and focus ring

- `rounded-sm` (8px), `rounded-md` (10px), `rounded-card` (14px), `rounded-full`.
- `ring` is 2px wide. Use `focus-visible:ring` on every interactive element and pick the color with `ring-<color>`.

### Typography

- Families: `font-sans` (Inter) and `font-mono` (JetBrains Mono).
- Text styles: `text-display-lg`, `text-display-lg-mobile`, `text-headline-lg`, `text-headline-md`, `text-title-md`, `text-body-md`, `text-body-sm`, `text-label-lg`, `text-label-md`, `text-label-sm`, `text-mono-lg`, `text-mono-md`, `text-mono-sm`.
- Each text style sets size, line height, letter spacing and weight together. Do not add `leading-*`, `tracking-*` or a size next to it.
- `text-mono-*` sets the size only. Always add `font-mono` next to it: `font-mono text-mono-md`.
- Font weights (`font-bold`) and the other Tailwind defaults for breakpoints, easing, animation, blur and aspect ratio still work.

### Dark mode

Set `data-theme="dark"` or `data-theme="light"` on `<html>`. With no attribute, the theme follows `prefers-color-scheme`.

The tokens switch their values. Components do not change. Never write `dark:`: the lint forbids it.

### What does not exist, and the rule

Figma has no token for these, so the code has none either:

- shadows (`shadow-*`)
- numeric spacing (`p-4`)
- default text sizes (`text-sm`)
- icon sizes
- brand display headings (Inter Extra Bold, 800, line height 105%): the brand guidelines describe them, but Figma has no text style yet

Icon size and brand display headings are known gaps in the Figma file.

The rule: never add a token in code. Create the token in Figma first, then sync it. See `docs/figma-sync.md` in the design repo.

## Assets

`@domestik-io/assets` ships the logos, favicons and fonts.

- Fonts: `@import "@domestik-io/assets/fonts.css";`. Inter and JetBrains Mono, self-hosted, variable weight.
- Logos: `@domestik-io/assets/logo/*`. Favicons: `@domestik-io/assets/favicon/*`.
- Never redraw, trace or re-export a logo. Use the files from the package.

Logo rules, from the Figma brand guidelines:

- Clear space: half the monogram height on all sides.
- Minimum size: 120 px wide on screen for the full logo, 16 px for the monogram. In print: 30 mm and 6 mm.
- Four versions only: color on light, color on dark, mono navy, mono white.
- Do not distort, recolor, add effects (shadow, gradient, outline) or rotate.
- The monogram always sits on its rounded yellow square: app icon, favicon, social avatar, collapsed sidebar.

Color rules from the brand guidelines:

- Yellow is rare: one yellow element per screen.
- Yellow is never text on a light background.
- On yellow, text is navy (`text-on-brand-yellow`).
- On navy, text is off-white and yellow is for the one highlighted word or figure.

Typography rules from the brand guidelines:

- Body text: Inter Regular or Medium, at most 70 characters per line.
- JetBrains Mono is for code, commands, resource names, URLs and identifiers. Never for headings.

## Copying these standards into another repo

Copy these files from the design repo, then change only what is listed.

| File                   | What to change                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| `AGENTS.md`            | Add repo-specific notes in the last section only                               |
| `eslint.config.js`     | The Tailwind block: `files`, `cwd`, `entryPoint` and the parser (see below)    |
| `stylelint.config.js`  | The `files` of the overrides. Drop the overrides for `packages/tokens`         |
| `.prettierrc.json`     | `tailwindStylesheet`: the path of the app CSS                                  |
| `.prettierignore`      | The paths of generated files                                                   |
| `knip.json`            | The workspaces of the repo                                                     |
| `commitlint.config.js` | Nothing                                                                        |
| `tsconfig.base.json`   | Nothing                                                                        |
| `.nvmrc`               | Nothing. Keep the same Node version                                            |
| `package.json`         | Copy `packageManager`, `engines`, the scripts and the devDependencies you need |
| `.github/workflows`    | Copy `ci.yml`. Keep the actions pinned by digest                               |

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

1. `files`: the HTML, JSX or Astro files of that app.
2. `cwd`: the app directory.
3. `entryPoint`: the app CSS.
4. The parser: for Astro or JSX, use the matching parser (`astro-eslint-parser`, or the TypeScript parser with JSX enabled) in place of `@html-eslint/parser`.

Keep the rules as they are. Do not turn one off to make a file pass.

## Repo-specific notes (domestik-design)

- Layout: `packages/tokens` (generator and theme), `packages/assets` (logos, favicons, fonts), `examples/tailwind` (a consumer that CI compiles and lints).
- Source of truth: `packages/tokens/figma/figma-export.json` is the Figma snapshot. `packages/tokens/tokens/*.json` are the DTCG tokens. `dist/theme.css`, `dist/index.js` and `dist/index.d.ts` are generated and committed. Never edit them by hand.
- Change a token: change Figma, then follow `docs/figma-sync.md`. The conformance test compares the JSON with the snapshot.
- `packages/assets/dist/` is built (`pnpm build`) and git-ignored. PNG and ICO bytes depend on the libvips build.
- No hex color outside `packages/tokens` and the raw Figma exports in `packages/assets/src/figma/`.
- TypeScript is pinned to 6.0.3, because typescript-eslint 8.76.0 accepts `<6.1.0`. Renovate will propose 7 once typescript-eslint supports it.
- Releases: release-please opens one release PR per package. Title PRs with Conventional Commits. Use `feat:` when the PR contains a feature.
