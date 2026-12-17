# domestik-design

Design tokens and brand assets for Domestik. Figma is the source of truth.

This repo publishes two npm packages:

- `@domestik-io/tokens`: the design tokens as a Tailwind v4 `theme.css` (semantic colors, spacing, radius, text styles, dark mode) and TypeScript types of the token names.
- `@domestik-io/assets`: the optimized logos (SVG), the favicons and the self-hosted Inter and JetBrains Mono fonts.

Front-end standards are in [AGENTS.md](AGENTS.md).

## Install

```sh
pnpm add @domestik-io/tokens @domestik-io/assets
```

## Usage with Tailwind v4

Import Tailwind, the tokens and the fonts in your CSS entry file. Keep this order:

```css
@import "tailwindcss";
@import "@domestik-io/tokens/theme.css";
@import "@domestik-io/assets/fonts.css";
```

Fonts: with the Tailwind CLI, copy `@domestik-io/assets/fonts/*` next to the output CSS, because the CLI does not rewrite `url()` (see `examples/tailwind`). Vite and Astro (`@tailwindcss/vite`) rewrite and bundle them automatically.

Only the Figma tokens make utilities. Default scales such as `p-4`, `text-sm` and `bg-red-500` are removed.

```html
<html lang="en" data-theme="light">
  <body class="bg-surface font-sans text-body-md text-on-surface">
    <section class="rounded-card bg-surface-container-low p-lg">
      <button
        class="min-h-target-min rounded-md bg-brand-yellow px-lg text-label-lg text-on-brand-yellow focus-visible:ring"
      >
        Action
      </button>
      <code class="font-mono text-mono-md">pnpm add @domestik-io/tokens</code>
    </section>
  </body>
</html>
```

`text-mono-*` sets the size only: add `font-mono` next to it.

### Dark mode

Set `data-theme="dark"` or `data-theme="light"` on `<html>`. With no attribute, the theme follows `prefers-color-scheme`. The attribute only works on `<html>`: a nested `data-theme="light"` inside a dark subtree has no effect. The dark overrides are unlayered on purpose, so they win whatever layer order you declare: do not override `--color-*` from a layer. Do not use the `dark:` variant: the token values switch, your classes stay the same.

### Token names in TypeScript

```ts
import type { ColorToken, TextStyleToken } from "@domestik-io/tokens";
```

The package also exports the name lists (`colorTokens`, `spacingTokens`, `containerTokens`, `radiusTokens`, `textStyleTokens`, `fontFamilyTokens`). `theme.css` holds the values. The usage rules are in [AGENTS.md](AGENTS.md).

### Logos and favicons

The files are in `@domestik-io/assets/logo/*` and `@domestik-io/assets/favicon/*`. See [packages/assets/README.md](packages/assets/README.md). Follow the logo rules in [AGENTS.md](AGENTS.md).

## Never create a token outside Figma

A token that is not in Figma does not exist. To add or change one, change Figma first, then run the sync: see [docs/figma-sync.md](docs/figma-sync.md). A conformance test compares the tokens with the Figma snapshot, and CI fails if they differ.

Some things have no token in Figma yet: shadows, numeric spacing, default text sizes, icon sizes and brand display headings.

## Development

Requirements: Node 26.15.1 (`.nvmrc`) and pnpm 12.29.0.

Node 26 ships no corepack. Run pnpm with `npx -y pnpm@12.29.0 <command>`, or install it once with `npm i -g pnpm@12.29.0`. The examples below use `pnpm`.

```sh
pnpm install
pnpm build            # builds the assets (dist is git-ignored)
pnpm check:generated  # the committed tokens dist matches the JSON
pnpm lint             # ESLint, run from the repo root
pnpm format:check     # Prettier (pnpm format to fix)
pnpm stylelint
pnpm knip
pnpm typecheck
pnpm test
pnpm --filter @domestik-io/tokens generate   # regenerate tokens/dist
```

CI runs the same commands, and checks the PR title as a Conventional Commit.

TypeScript is pinned to 6.0.3, because typescript-eslint 8.76.0 accepts `<6.1.0`. Renovate will propose 7 once it is supported.

Releases use release-please: one release PR for both packages (one tag and changelog each), then publish to npm from CI.

## Licenses

- Code: Apache-2.0, see [LICENSE](LICENSE).
- Brand (logos, favicons, name): all rights reserved, see [LICENSE-BRAND](LICENSE-BRAND).
- Fonts (Inter, JetBrains Mono): SIL Open Font License 1.1. The files are in `@domestik-io/assets/fonts/*`, with their license texts.
