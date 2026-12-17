import { loadTokenFile } from "./dtcg.js";
import type { TokenTree } from "./types.js";

/** The four DTCG files. Light and dark colors share the `color.*` path namespace, so they
 *  are separate trees (one per mode), never merged. */
export interface TokenSources {
  colorLight: TokenTree;
  colorDark: TokenTree;
  dimension: TokenTree;
  typography: TokenTree;
}

export const DEFAULT_TOKENS_DIR = new URL("../tokens/", import.meta.url);

export async function loadTokenSources(
  dir: URL = DEFAULT_TOKENS_DIR,
): Promise<TokenSources> {
  const [colorLight, colorDark, dimension, typography] = await Promise.all([
    loadTokenFile(new URL("color.light.json", dir)),
    loadTokenFile(new URL("color.dark.json", dir)),
    loadTokenFile(new URL("dimension.json", dir)),
    loadTokenFile(new URL("typography.json", dir)),
  ]);
  return { colorLight, colorDark, dimension, typography };
}
