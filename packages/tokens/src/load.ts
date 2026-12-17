import { flattenTokens, type FlatToken } from "./dtcg.js";
import { loadTokenSources } from "./sources.js";
import { validateTokenTree } from "./validate.js";

/** Validated, alias-resolved tokens, in the order of the source files. */
export interface ThemeTokens {
  colorLight: FlatToken[];
  colorDark: FlatToken[];
  dimension: FlatToken[];
  typography: FlatToken[];
}

/** Validates all four source trees and aborts on the first file that has errors:
 *  `flattenTokens` trusts value shapes, so nothing invalid may reach it. */
export async function loadValidatedTokens(dir?: URL): Promise<ThemeTokens> {
  const sources = await loadTokenSources(dir);
  const problems = Object.entries(sources).flatMap(([name, tree]) =>
    validateTokenTree(tree).map(
      (error) => `${name}: ${error.path}: ${error.message}`,
    ),
  );
  if (problems.length > 0) {
    throw new Error(`Invalid token sources:\n${problems.join("\n")}`);
  }
  return {
    colorLight: flattenTokens(sources.colorLight),
    colorDark: flattenTokens(sources.colorDark),
    dimension: flattenTokens(sources.dimension),
    typography: flattenTokens(sources.typography),
  };
}
