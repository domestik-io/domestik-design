import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { dist, normalizeColor, src, tokenHex } from "./helpers.js";

const VARIANTS = {
  "logo-horizontal-color-on-light": [
    "brand-yellow",
    "brand-navy",
    "brand-navy",
  ],
  "logo-horizontal-color-on-dark": [
    "brand-yellow",
    "brand-navy",
    "sidebar-on-surface",
  ],
  "logo-horizontal-mono-navy": ["brand-navy", "white", "brand-navy"],
  "logo-horizontal-mono-white": ["white", "brand-navy", "sidebar-on-surface"],
} as const;

async function resolveColor(name: string): Promise<string> {
  return name === "white" ? normalizeColor(name) : tokenHex(name);
}

function paintColors(svg: string): string[] {
  return [...svg.matchAll(/\b(?:fill|stroke)="([^"]+)"/g)].map(
    ([, value]) => value ?? "",
  );
}

async function read(base: URL, name: string): Promise<string> {
  return readFile(new URL(`${name}.svg`, base), "utf8");
}

const allowed = new Set([
  await tokenHex("brand-yellow"),
  await tokenHex("brand-navy"),
  await tokenHex("sidebar-on-surface"),
  normalizeColor("white"),
  "none",
]);

const cases = [
  ...Object.keys(VARIANTS).map((name) => ({ name, size: [203, 44] as const })),
  { name: "mark", size: [28, 28] as const },
];

describe.each(cases)("$name", ({ name, size: [width, height] }) => {
  it("parses, keeps viewBox and intrinsic size, and is smaller than its source", async () => {
    const [source, output] = await Promise.all([
      read(src, name),
      read(new URL("logo/", dist), name),
    ]);
    const meta = await sharp(Buffer.from(output)).metadata();
    expect([meta.width, meta.height]).toEqual([width, height]);
    expect(output).toContain(
      `viewBox="0 0 ${String(width)} ${String(height)}"`,
    );
    expect(output).toContain(`width="${String(width)}"`);
    expect(output).toContain(`height="${String(height)}"`);
    expect(output.length).toBeLessThan(source.length);
  });

  it("only paints with brand palette colors", async () => {
    const output = await read(new URL("logo/", dist), name);
    for (const color of paintColors(output)) {
      expect(allowed, color).toContain(normalizeColor(color));
    }
  });
});

describe.each(Object.entries(VARIANTS))("%s", (name, triple) => {
  it("keeps the Figma color triple (square, D, wordmark)", async () => {
    const output = await read(new URL("logo/", dist), name);
    // Document order: square, D stroke, dot, wordmark, then the clip rect in <defs>.
    const [square, d, , wordmark] = paintColors(output)
      .filter((color) => color !== "none")
      .map(normalizeColor);
    expect([square, d, wordmark]).toEqual(
      await Promise.all(triple.map(resolveColor)),
    );
  });
});
