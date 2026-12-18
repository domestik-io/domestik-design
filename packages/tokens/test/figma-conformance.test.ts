import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { flattenTokens, type FlatToken } from "../src/dtcg.js";
import { loadTokenSources } from "../src/sources.js";

interface FigmaCollection {
  name: string;
  mode: string;
  variables: Record<string, string | number>;
}

interface FigmaTextStyle {
  description: string;
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  lineHeight: number;
  letterSpacing: number;
}

interface FigmaSnapshot {
  collections: FigmaCollection[];
  textStyles: Record<string, FigmaTextStyle>;
  variableScopes: Record<string, string[]>;
}

const snapshot = JSON.parse(
  readFileSync(new URL("../figma/figma-export.json", import.meta.url), "utf8"),
) as FigmaSnapshot;

const sources = await loadTokenSources();
const tokensByFile = {
  light: flattenTokens(sources.colorLight),
  dark: flattenTokens(sources.colorDark),
  dimension: flattenTokens(sources.dimension),
  typography: flattenTokens(sources.typography),
};

function origin(token: FlatToken): Record<string, unknown> {
  const value = token.extensions["io.domestik.figma"];
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function findVariable(
  tokens: FlatToken[],
  collection: string,
  variable: string,
) {
  return tokens.find((token) => {
    const o = origin(token);
    return o.variable === variable && o.collection === collection;
  });
}

function collectionTokens(name: string): FlatToken[] {
  if (name.endsWith("Clair")) return tokensByFile.light;
  if (name.endsWith("Sombre")) return tokensByFile.dark;
  return tokensByFile.dimension;
}

function pxOf(value: unknown): number {
  const dimension = value as { value: number; unit: string };
  expect(dimension.unit).toBe("px");
  return dimension.value;
}

describe("Figma snapshot conformance: variables", () => {
  it("has the expected variable counts", () => {
    const [light, dark, dimensions] = snapshot.collections;
    expect(Object.keys(light?.variables ?? {})).toHaveLength(33);
    expect(Object.keys(dark?.variables ?? {})).toHaveLength(33);
    expect(Object.keys(dimensions?.variables ?? {})).toHaveLength(25);
  });

  for (const collection of snapshot.collections) {
    describe(collection.name, () => {
      for (const [variable, expected] of Object.entries(collection.variables)) {
        it(`${variable} matches`, () => {
          const token = findVariable(
            collectionTokens(collection.name),
            collection.name,
            variable,
          );
          if (!token) throw new Error(`no token for ${variable}`);
          if (typeof expected === "string") {
            expect(token.type).toBe("color");
            expect((token.value as { hex: string }).hex).toBe(
              expected.toLowerCase(),
            );
          } else {
            expect(token.type).toBe("dimension");
            expect(pxOf(token.value)).toBe(expected);
          }
          expect(origin(token).scopes).toEqual(
            snapshot.variableScopes[variable],
          );
        });
      }
    });
  }

  it("records scopes for exactly the variables of the collections", () => {
    const names = new Set(
      snapshot.collections.flatMap((c) => Object.keys(c.variables)),
    );
    expect(new Set(Object.keys(snapshot.variableScopes))).toEqual(names);
  });
});

describe("Figma snapshot conformance: text styles", () => {
  for (const [style, expected] of Object.entries(snapshot.textStyles)) {
    it(`${style} matches`, () => {
      const token = tokensByFile.typography.find(
        (t) => origin(t).style === style,
      );
      expect(token, `no token for ${style}`).toBeDefined();
      const value = token?.value as {
        fontFamily: string[];
        fontSize: { value: number; unit: string };
        fontWeight: number;
        letterSpacing: { value: number; unit: string };
        lineHeight: number;
      };
      expect(value.fontFamily[0]).toBe(expected.fontFamily);
      expect(pxOf(value.fontSize)).toBe(expected.fontSize);
      expect(value.fontWeight).toBe(expected.fontWeight);
      expect(pxOf(value.letterSpacing)).toBe(expected.letterSpacing);
      expect(
        Math.abs(value.lineHeight * expected.fontSize - expected.lineHeight),
      ).toBeLessThan(0.01);
      expect(token?.description).toBe(expected.description);
    });
  }
});

describe("Figma snapshot conformance: uniqueness", () => {
  it("each (collection, variable) and each style origin appears on exactly one token", () => {
    const seen = new Map<string, string[]>();
    for (const token of Object.values(tokensByFile).flat()) {
      const o = origin(token);
      const key =
        typeof o.style === "string"
          ? `style:${o.style}`
          : typeof o.variable === "string"
            ? `variable:${String(o.collection)}:${o.variable}`
            : undefined;
      if (key === undefined) continue;
      seen.set(key, [...(seen.get(key) ?? []), token.path.join(".")]);
    }
    const duplicated = [...seen].filter(([, paths]) => paths.length !== 1);
    expect(duplicated).toEqual([]);
    expect(seen.size).toBe(33 + 33 + 25 + 17);
  });
});

describe("Figma snapshot conformance: no orphans", () => {
  it("every DTCG token has a Figma origin, except the font-family tokens", () => {
    const all = Object.values(tokensByFile).flat();
    const orphans = all
      .filter((token) => {
        const o = origin(token);
        return o.variable === undefined && o.style === undefined;
      })
      .map((token) => token.path.join("."));
    expect(orphans.sort()).toEqual(["font-family.mono", "font-family.sans"]);
  });

  it("every DTCG origin exists in the snapshot", () => {
    const variables = new Set(
      snapshot.collections.flatMap((c) => Object.keys(c.variables)),
    );
    const styles = new Set(Object.keys(snapshot.textStyles));
    for (const token of Object.values(tokensByFile).flat()) {
      const o = origin(token);
      if (typeof o.variable === "string")
        expect(variables).toContain(o.variable);
      if (typeof o.style === "string") expect(styles).toContain(o.style);
    }
  });
});
