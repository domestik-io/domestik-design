import { GENERATED_HEADER } from "./css.js";
import type { ThemeTokens } from "./load.js";
import { nameTokens } from "./names.js";

/** Exported name, type name, and the token names (as Tailwind utilities spell them). */
function groups(tokens: ThemeTokens): [string, string, string[]][] {
  const named = nameTokens(tokens);
  const names = (entries: { name: string }[]) =>
    entries.map((entry) => entry.name);
  return [
    ["colorTokens", "ColorToken", names(named.colors)],
    [
      "spacingTokens",
      "SpacingToken",
      names([...named.spacing, ...named.targets, ...named.icons]),
    ],
    ["containerTokens", "ContainerToken", names(named.containers)],
    ["radiusTokens", "RadiusToken", names(named.radius)],
    ["textStyleTokens", "TextStyleToken", names(named.textStyles)],
    ["fontFamilyTokens", "FontFamilyToken", names(named.fonts)],
  ];
}

const tuple = (names: string[]) =>
  `[${names.map((name) => JSON.stringify(name)).join(", ")}]`;

export function renderTypes(tokens: ThemeTokens): { js: string; dts: string } {
  const header = `/* ${GENERATED_HEADER} */\n`;
  const entries = groups(tokens);
  const js = entries
    .map(([id, , names]) => `export const ${id} = ${tuple(names)};`)
    .join("\n");
  const dts = entries
    .map(
      ([id, type, names]) =>
        `export declare const ${id}: readonly ${tuple(names)};\nexport type ${type} = (typeof ${id})[number];`,
    )
    .join("\n");
  return { js: `${header}${js}\n`, dts: `${header}${dts}\n` };
}
