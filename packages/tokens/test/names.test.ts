import { describe, expect, it } from "vitest";
import { loadValidatedTokens } from "../src/load.js";
import { nameTokens } from "../src/names.js";

describe("nameTokens", () => {
  it("throws for a size token that is not a container, a target, an icon or the focus ring", async () => {
    const tokens = await loadValidatedTokens();
    const size = tokens.dimension.find((token) => token.path[0] === "size");
    if (!size) throw new Error("no size token in the sources");
    const stray = { ...size, path: ["size", "avatar"] };
    expect(() =>
      nameTokens({ ...tokens, dimension: [...tokens.dimension, stray] }),
    ).toThrow(/unclassified size token.*size\.avatar/);
  });

  it("classifies size.icon-* as icon sizes", async () => {
    const tokens = await loadValidatedTokens();
    expect(nameTokens(tokens).icons.map(({ name }) => name)).toEqual([
      "icon-sm",
      "icon-md",
    ]);
  });

  it("classifies every real size token", async () => {
    const tokens = await loadValidatedTokens();
    expect(() => nameTokens(tokens)).not.toThrow();
  });
});
