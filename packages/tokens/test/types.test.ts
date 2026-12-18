import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { loadValidatedTokens } from "../src/load.js";
import { renderTypes } from "../src/types-file.js";

const tokens = await loadValidatedTokens();
const { js, dts } = renderTypes(tokens);

async function dist(name: string): Promise<string> {
  return readFile(new URL(`../dist/${name}`, import.meta.url), "utf8");
}

describe("token-name types", () => {
  it("lists 33 unique colors and 17 text styles", async () => {
    const module = (await import("../dist/index.js")) as {
      colorTokens: readonly string[];
      textStyleTokens: readonly string[];
      fontFamilyTokens: readonly string[];
    };
    expect(new Set(module.colorTokens).size).toBe(33);
    expect(module.textStyleTokens).toHaveLength(17);
    expect(module.fontFamilyTokens).toEqual(["sans", "mono"]);
  });

  it("names tokens as Tailwind utilities do", () => {
    expect(js).toContain('"on-surface"');
    expect(js).toContain('"target-min"');
    expect(js).toContain('"icon-md"');
    expect(js).toContain('"brand-xl"');
    expect(js).toContain('"content-max"');
    expect(js).not.toContain("color.");
  });

  it("derives the types from the tuples", () => {
    expect(dts).toContain(
      "export type ColorToken = (typeof colorTokens)[number];",
    );
    expect(dts).toContain("export declare const radiusTokens: readonly [");
  });

  it("matches the committed dist files", async () => {
    expect(await dist("index.d.ts")).toBe(dts);
    expect(await dist("index.js")).toBe(js);
  });
});
