# Figma sync

Figma is the source of truth. This page explains how a change in Figma reaches the tokens and the assets. It is the conformance control of the repo.

Figma file key: `1LD0yIIDsxvJyGgaIKRkrI`.

## Why this is a procedure and not a script

The Figma Variables REST API needs an Enterprise plan. We do not have it. So Claude reads the file through the Figma MCP, with read-only Plugin API calls, and writes the snapshot. The procedure is manual but strict, and a test checks the result.

## What is checked

`packages/tokens/figma/figma-export.json` is the Figma snapshot. The conformance test (`packages/tokens/test/figma-conformance.test.ts`) compares it with `packages/tokens/tokens/*.json`. CI also regenerates `dist/` and fails on any diff (`pnpm check:generated`).

If Figma changed and the snapshot was not refreshed, nothing fails: the sync is a deliberate step. If the snapshot changed and the tokens did not follow, the conformance test fails.

## Sync the tokens

1. Create a branch. Never commit on `main`.
2. With the Figma MCP, run read-only Plugin API calls on the file:
   - `figma.variables.getLocalVariableCollectionsAsync()` with the variables of each collection and their values for every mode (light and dark) and their scopes.
   - `figma.getLocalTextStylesAsync()` for the text styles.
3. Batch the reads. The Figma MCP Starter plan has a low call quota. One script that returns everything is better than many small calls.
4. Rewrite `packages/tokens/figma/figma-export.json` from the result. Keep the `brandGuidelines` section unless the Charte graphique section of the file changed. Round letter-spacing to 2 decimals: Figma returns float32 noise such as `-0.4000000059604645`.
5. Update `packages/tokens/tokens/*.json` to match (`color.light.json`, `color.dark.json`, `dimension.json`, `typography.json`):
   - Colors: DTCG `$value` with `colorSpace`, `components` (0..1) and `hex`. The light and dark files have the same token paths.
   - Dimensions: `{ "value": n, "unit": "px" }`.
   - Keep the origin in `$extensions["io.domestik.figma"]` (`collection`, `variable`, `scopes`).
6. Regenerate the outputs:

   ```sh
   pnpm --filter @domestik-io/tokens generate
   ```

7. Run the checks: `pnpm test`, `pnpm check:generated`, `pnpm lint`, `pnpm typecheck`.
8. Open a PR. Title it `feat(tokens): ...` when you add a token, `fix(tokens): ...` when you correct a value. Squash merge uses the title for the release notes.

The conformance test is the check. If it fails, the JSON and the snapshot disagree: fix the JSON, not the test.

Never add a value that is not in Figma. If something is missing, add it to Figma first.

## Update the SVGs

The logos come from Figma too.

1. With the Figma MCP, export each logo node with `exportAsync` in SVG format. Outline the text, so the SVG does not depend on a font.
2. Batch the exports in one call. The quota is low.
3. Write the raw files into `packages/assets/src/figma/`. Keep the existing file names (`mark.svg` and the four `logo-horizontal-*.svg`).
4. Do not optimize them by hand. Run `pnpm build`: the build optimizes the SVGs with svgo and writes the favicons.
5. Run `pnpm test`. The assets tests check the built files.
6. Open a PR with `feat(assets): ...` or `fix(assets): ...`.

The raw Figma exports are the only place besides `packages/tokens` where hex colors are allowed.

## Add something that Figma does not have

Shadows, numeric spacing, default text sizes, icon sizes and brand display headings have no token. Do not add them in code. Create the variable or the style in Figma, then run the sync above.
