import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { renderThemeCss } from "./css.js";
import { loadValidatedTokens } from "./load.js";
import { renderTypes } from "./types-file.js";

export const DEFAULT_DIST_DIR = new URL("../dist/", import.meta.url);

/** File name in `dist/` to its content. */
export async function generateFiles(
  tokensDir?: URL,
): Promise<Record<string, string>> {
  const tokens = await loadValidatedTokens(tokensDir);
  const { js, dts } = renderTypes(tokens);
  return {
    "theme.css": renderThemeCss(tokens),
    "index.js": js,
    "index.d.ts": dts,
  };
}

/** Names of the files in `distDir` that are missing or differ from the generated output. */
export async function checkDist(distDir: URL | string): Promise<string[]> {
  const base =
    typeof distDir === "string" ? pathToFileURL(`${distDir}/`) : distDir;
  const stale: string[] = [];
  for (const [name, content] of Object.entries(await generateFiles())) {
    const actual = await readFile(new URL(name, base), "utf8").catch(
      () => undefined,
    );
    if (actual !== content) stale.push(name);
  }
  return stale;
}
