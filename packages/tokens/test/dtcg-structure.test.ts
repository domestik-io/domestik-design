import { describe, expect, it } from "vitest";
import { flattenTokens, type TokenTree } from "../src/dtcg.js";
import { loadTokenSources } from "../src/sources.js";
import { validateTokenTree } from "../src/validate.js";

const sources = await loadTokenSources();
const files: [string, TokenTree][] = [
  ["color.light", sources.colorLight],
  ["color.dark", sources.colorDark],
  ["dimension", sources.dimension],
  ["typography", sources.typography],
];

const red = {
  colorSpace: "srgb",
  components: [1, 0, 0],
  hex: "#ff0000",
};

function messages(tree: unknown): string[] {
  return validateTokenTree(tree).map(
    (error) => `${error.path}: ${error.message}`,
  );
}

describe("token files", () => {
  it.each(files)("%s validates with zero errors", (_name, tree) => {
    expect(validateTokenTree(tree)).toEqual([]);
  });

  it.each(files)("%s flattens without throwing", (_name, tree) => {
    expect(flattenTokens(tree).length).toBeGreaterThan(0);
  });

  it("light and dark colors have the same token paths", () => {
    const paths = (tree: TokenTree) =>
      flattenTokens(tree).map((token) => token.path.join("."));
    expect(paths(sources.colorDark)).toEqual(paths(sources.colorLight));
  });

  it("resolves typography aliases to the font stacks", () => {
    const body = flattenTokens(sources.typography).find(
      (token) => token.path.join(".") === "text.body-md",
    );
    expect(body?.type).toBe("typography");
    expect(body?.value).toMatchObject({
      fontFamily: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
    });
  });
});

describe("validateTokenTree negative cases", () => {
  it("rejects a token without a resolvable $type", () => {
    const errors = messages({ a: { $value: 1 } });
    expect(errors).toContainEqual(
      expect.stringContaining("a: no resolvable $type"),
    );
  });

  it("rejects an unknown $type", () => {
    const errors = messages({ a: { $type: "gradient", $value: 1 } });
    expect(errors).toContainEqual(expect.stringContaining("unknown $type"));
  });

  it("inherits $type from the group", () => {
    expect(messages({ g: { $type: "number", a: { $value: 1 } } })).toEqual([]);
  });

  it("rejects a hex that does not match the components", () => {
    const errors = messages({
      c: { $type: "color", $value: { ...red, hex: "#00ff00" } },
    });
    expect(errors).toContainEqual(expect.stringContaining("hex"));
  });

  it("rejects an uppercase hex", () => {
    const errors = messages({
      c: { $type: "color", $value: { ...red, hex: "#FF0000" } },
    });
    expect(errors).toContainEqual(expect.stringContaining("hex"));
  });

  it("rejects color components outside 0..1", () => {
    const errors = messages({
      c: { $type: "color", $value: { ...red, components: [255, 0, 0] } },
    });
    expect(errors).toContainEqual(expect.stringContaining("components"));
  });

  it("rejects a dangling alias", () => {
    const errors = messages({
      a: { $type: "number", $value: "{missing.token}" },
    });
    expect(errors).toContainEqual(expect.stringContaining("missing.token"));
  });

  it("rejects an alias cycle", () => {
    const errors = messages({
      a: { $type: "number", $value: "{b}" },
      b: { $type: "number", $value: "{a}" },
    });
    expect(errors).toContainEqual(expect.stringContaining("cycle"));
  });

  it("rejects a name containing a dot", () => {
    const errors = messages({ "a.b": { $type: "number", $value: 1 } });
    expect(errors).toContainEqual(expect.stringContaining('"a.b"'));
  });

  it("rejects names containing braces", () => {
    expect(messages({ "a{b": { $type: "number", $value: 1 } })).not.toEqual([]);
    expect(messages({ "a}b": { $type: "number", $value: 1 } })).not.toEqual([]);
  });

  it("rejects an unknown $-prefixed key", () => {
    const errors = messages({ a: { $type: "number", $value: 1, $foo: true } });
    expect(errors).toContainEqual(expect.stringContaining("$foo"));
  });

  it("rejects a dimension unit other than px or rem", () => {
    const errors = messages({
      d: { $type: "dimension", $value: { value: 1, unit: "em" } },
    });
    expect(errors).toContainEqual(expect.stringContaining("unit"));
  });

  it("rejects a typography value with a missing property", () => {
    const errors = messages({
      t: {
        $type: "typography",
        $value: {
          fontFamily: ["Inter"],
          fontSize: { value: 14, unit: "px" },
          fontWeight: 400,
          letterSpacing: { value: 0, unit: "px" },
        },
      },
    });
    expect(errors).toContainEqual(expect.stringContaining("lineHeight"));
  });

  it("rejects a typography property of the wrong sub-type", () => {
    const errors = messages({
      t: {
        $type: "typography",
        $value: {
          fontFamily: ["Inter"],
          fontSize: 14,
          fontWeight: 400,
          letterSpacing: { value: 0, unit: "px" },
          lineHeight: 1.5,
        },
      },
    });
    expect(errors).toContainEqual(expect.stringContaining("fontSize"));
  });
});

describe("flattenTokens", () => {
  it("throws on a dangling alias", () => {
    expect(() =>
      flattenTokens({ a: { $type: "number", $value: "{nope}" } }),
    ).toThrow(/nope/);
  });

  it("throws on an alias cycle", () => {
    expect(() =>
      flattenTokens({
        a: { $type: "number", $value: "{b}" },
        b: { $type: "number", $value: "{a}" },
      }),
    ).toThrow(/cycle/);
  });

  it("resolves chained aliases and inherits the target type", () => {
    const flat = flattenTokens({
      a: { $type: "number", $value: 7 },
      b: { $value: "{a}" },
      c: { $value: "{b}", $description: "chained" },
    });
    const c = flat.find((token) => token.path[0] === "c");
    expect(c).toMatchObject({
      type: "number",
      value: 7,
      description: "chained",
    });
  });
});
