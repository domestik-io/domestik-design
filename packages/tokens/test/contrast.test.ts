import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";
import { contrastRatio } from "../src/contrast.js";
import { loadValidatedTokens, type ThemeTokens } from "../src/load.js";

const TEXT_AA = 4.5;
const NON_TEXT_AA = 3;

describe("contrastRatio", () => {
  it("is 21 for black on white", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
  });

  it("is 1 for the same color", () => {
    expect(contrastRatio("#facc15", "#facc15")).toBeCloseTo(1, 5);
  });

  it("gives about 4.48 for #777777 on white", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("does not depend on the order of the arguments", () => {
    expect(contrastRatio("#0b1020", "#facc15")).toBe(
      contrastRatio("#facc15", "#0b1020"),
    );
  });

  it("ignores the case of the hex digits", () => {
    expect(contrastRatio("#FACC15", "#0B1020")).toBe(
      contrastRatio("#facc15", "#0b1020"),
    );
  });
});

interface BrandPair {
  fg: string;
  bg: string;
  rule: string;
  expect: "pass" | "fail";
}

async function loadBrandPairs(): Promise<BrandPair[]> {
  const raw = await readFile(
    new URL("../figma/figma-export.json", import.meta.url),
    "utf8",
  );
  const snapshot = JSON.parse(raw) as {
    brandGuidelines: { contrastPairs: BrandPair[] };
  };
  return snapshot.brandGuidelines.contrastPairs;
}

describe("brand guideline pairs (Figma snapshot)", async () => {
  const pairs = await loadBrandPairs();

  it.each(
    pairs.map(
      (pair) => [`${pair.expect}: ${pair.fg} on ${pair.bg}`, pair] as const,
    ),
  )("%s", (_name, pair) => {
    const ratio = contrastRatio(pair.fg, pair.bg);
    const message = `${pair.fg} on ${pair.bg} = ${ratio.toFixed(2)} (${pair.rule})`;
    if (pair.expect === "pass") {
      expect(ratio, message).toBeGreaterThanOrEqual(TEXT_AA);
    } else {
      expect(ratio, message).toBeLessThan(TEXT_AA);
    }
  });

  it("includes yellow on white as a failing pair", () => {
    expect(
      pairs.some(
        (pair) =>
          pair.expect === "fail" &&
          pair.fg.toLowerCase() === "#facc15" &&
          pair.bg.toLowerCase() === "#ffffff",
      ),
    ).toBe(true);
  });
});

type Mode = "light" | "dark";
const MODES: Mode[] = ["light", "dark"];

let tokens: ThemeTokens;
beforeAll(async () => {
  tokens = await loadValidatedTokens();
});

function hexOf(mode: Mode, name: string): string {
  const list = mode === "light" ? tokens.colorLight : tokens.colorDark;
  const token = list.find(
    (candidate) => candidate.path.join(".") === `color.${name}`,
  );
  if (token?.type !== "color") {
    throw new Error(`color token "${name}" not found in ${mode} mode`);
  }
  return token.value.hex;
}

function ratioOf(mode: Mode, fg: string, bg: string) {
  const fgHex = hexOf(mode, fg);
  const bgHex = hexOf(mode, bg);
  const ratio = contrastRatio(fgHex, bgHex);
  return {
    ratio,
    detail: `${fg} ${fgHex} on ${bg} ${bgHex} = ${ratio.toFixed(2)}`,
  };
}

type Pair = readonly [fg: string, bg: string];

const SURFACES = [
  "surface",
  "surface-container-low",
  "surface-container",
  "surface-container-high",
];
const ROLES = [
  "primary",
  "primary-container",
  "secondary",
  "success",
  "success-container",
  "warning",
  "warning-container",
  "error",
  "error-container",
  "brand-yellow",
];

const TEXT_PAIRS: Pair[] = [
  ...["on-surface", "on-surface-variant"].flatMap((fg) =>
    SURFACES.map((bg): Pair => [fg, bg]),
  ),
  ...ROLES.map((role): Pair => [`on-${role}`, role]),
  ["sidebar-on-surface", "sidebar-surface"],
  ["sidebar-muted", "sidebar-surface"],
  // Accent colors used as text on the page background.
  ...["primary", "success", "warning", "error"].map((fg): Pair => [
    fg,
    "surface",
  ]),
];

describe.each(MODES)("%s mode", (mode) => {
  it.each(
    TEXT_PAIRS.map(([fg, bg]) => [`${mode}: ${fg} on ${bg}`, fg, bg] as const),
  )("%s reaches 4.5 (text AA)", (_name, fg, bg) => {
    const { ratio, detail } = ratioOf(mode, fg, bg);
    expect(ratio, detail).toBeGreaterThanOrEqual(TEXT_AA);
  });

  // `outline-variant` is a decorative divider: WCAG 1.4.11 exempts it, so it is
  // deliberately not tested against any surface. `outline` is a functional border.
  it(`${mode}: outline on surface reaches 3.0 (non-text AA)`, () => {
    const { ratio, detail } = ratioOf(mode, "outline", "surface");
    expect(ratio, detail).toBeGreaterThanOrEqual(NON_TEXT_AA);
  });
});

describe("forbidden pairs", () => {
  it.each(["surface", "surface-container-low"])(
    "light: brand-yellow as text on %s stays under 4.5",
    (bg) => {
      const { ratio, detail } = ratioOf("light", "brand-yellow", bg);
      expect(ratio, detail).toBeLessThan(TEXT_AA);
    },
  );
});
