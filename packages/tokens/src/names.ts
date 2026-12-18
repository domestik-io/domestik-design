import type { FlatToken } from "./dtcg.js";
import type { ThemeTokens } from "./load.js";

type OfType<T extends FlatToken["type"]> = Extract<FlatToken, { type: T }>;

/** Tokens of one `$type` whose path starts with `group`, with the name Tailwind utilities
 *  use (the path after the group), in source order. */
function named<T extends FlatToken["type"]>(
  tokens: readonly FlatToken[],
  type: T,
  group: string,
): { name: string; token: OfType<T> }[] {
  return tokens.flatMap((token) =>
    token.type === type && token.path[0] === group
      ? [{ name: token.path.slice(1).join("-"), token: token as OfType<T> }]
      : [],
  );
}

export interface NamedTokens {
  colors: ReturnType<typeof named<"color">>;
  spacing: ReturnType<typeof named<"dimension">>;
  radius: ReturnType<typeof named<"dimension">>;
  /** `size.sidebar-width`, `size.content-max` and `size.search-width`, which become
   *  container sizes. */
  containers: ReturnType<typeof named<"dimension">>;
  /** `size.target-*`, which join the spacing scale. */
  targets: ReturnType<typeof named<"dimension">>;
  /** `size.icon-*`, which join the spacing scale too (`size-icon-md`). */
  icons: ReturnType<typeof named<"dimension">>;
  /** The whole spacing scale: spacing, then targets, then icons. */
  spacingScale: ReturnType<typeof named<"dimension">>;
  focusRing: OfType<"dimension">;
  fonts: ReturnType<typeof named<"fontFamily">>;
  textStyles: ReturnType<typeof named<"typography">>;
}

const CONTAINERS = new Set(["sidebar-width", "content-max", "search-width"]);

const isTarget = (name: string): boolean => name.startsWith("target-");

const isIcon = (name: string): boolean => name.startsWith("icon-");

export function nameTokens(tokens: ThemeTokens): NamedTokens {
  const sizes = named(tokens.dimension, "dimension", "size");
  const focusRing = sizes.find((entry) => entry.name === "focus-ring");
  if (!focusRing) throw new Error("missing token size.focus-ring");
  // A size token outside these groups would silently vanish from theme.css.
  const unclassified = sizes.filter(
    ({ name }) =>
      !CONTAINERS.has(name) &&
      !isTarget(name) &&
      !isIcon(name) &&
      name !== "focus-ring",
  );
  if (unclassified.length > 0) {
    throw new Error(
      `unclassified size token(s): ${unclassified.map(({ name }) => `size.${name}`).join(", ")}`,
    );
  }
  const spacing = named(tokens.dimension, "dimension", "spacing");
  const targets = sizes.filter((entry) => isTarget(entry.name));
  const icons = sizes.filter((entry) => isIcon(entry.name));
  return {
    colors: named(tokens.colorLight, "color", "color"),
    spacing,
    radius: named(tokens.dimension, "dimension", "radius"),
    containers: sizes.filter((entry) => CONTAINERS.has(entry.name)),
    targets,
    icons,
    spacingScale: [...spacing, ...targets, ...icons],
    focusRing: focusRing.token,
    fonts: named(tokens.typography, "fontFamily", "font-family"),
    textStyles: named(tokens.typography, "typography", "text"),
  };
}

/** The dark counterpart of each light color, looked up by name so a missing or reordered
 *  token cannot silently shift values. */
export function darkColors(
  tokens: ThemeTokens,
): { name: string; token: OfType<"color"> }[] {
  const dark = new Map(
    named(tokens.colorDark, "color", "color").map((entry) => [
      entry.name,
      entry.token,
    ]),
  );
  return named(tokens.colorLight, "color", "color").map(({ name }) => {
    const token = dark.get(name);
    if (!token) throw new Error(`color.${name} has no dark value`);
    return { name, token };
  });
}
