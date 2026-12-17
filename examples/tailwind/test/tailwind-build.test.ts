import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = join(root, "src");
const output = join(root, "dist/output.css");
const probeInput = join(src, "probe.css");
const probeOutput = join(root, "dist/probe.css");
const layerInput = join(src, "layer-probe.css");
const layerOutput = join(root, "dist/layer-probe.css");

const tailwind = (...args: string[]): void => {
  execFileSync(
    join(root, "node_modules/.bin/tailwindcss"),
    ["--silent", "--cwd", src, ...args],
    {
      cwd: root,
    },
  );
};

// Depth of the `{` of the first rule that starts with `selector`: 0 means top level, so
// outside any `@layer` or `@media`.
const nestingDepth = (css: string, selector: string): number => {
  const index = css.indexOf(`${selector} {`);
  if (index < 0) throw new Error(`${selector} not found`);
  let depth = 0;
  for (const char of css.slice(0, index)) {
    if (char === "{") depth += 1;
    else if (char === "}") depth -= 1;
  }
  return depth;
};

// `.p-lg` must match the class and not `.p-lg\:hover` or a longer name.
const hasRule = (css: string, selector: string): boolean =>
  new RegExp(`${selector.replaceAll(".", "\\.")}\\s*[{,:]`).test(css);

describe("Tailwind build with the tokens", () => {
  let css = "";
  let probe = "";
  let layered = "";

  beforeAll(() => {
    // Same command as `pnpm build`, through npm so that node_modules/.bin is on the PATH.
    execFileSync("npm", ["run", "--silent", "build"], { cwd: root });
    css = readFileSync(output, "utf8");

    // A second build that forces classes the theme resets must have removed.
    writeFileSync(
      probeInput,
      // `p-xs` and `font-bold` are controls: absent from the page, but they exist, so they
      // must be generated. That proves `@source inline` works and the other classes are dropped.
      '@import "./input.css";\n@source inline("p-4 p-0 m-0 p-xs font-bold bg-red-500 text-sm shadow-md");\n',
    );
    // A consumer that declares `base` before `theme` (the Starlight layer order).
    writeFileSync(
      layerInput,
      [
        "@layer base, starlight, theme, components, utilities;",
        '@import "tailwindcss/theme.css" layer(theme);',
        '@import "tailwindcss/utilities.css" layer(utilities);',
        '@import "@domestik-io/tokens/theme.css";',
        '@source inline("bg-surface");',
        "",
      ].join("\n"),
    );
    try {
      tailwind("-i", "probe.css", "-o", probeOutput);
      probe = readFileSync(probeOutput, "utf8");
      tailwind("-i", "layer-probe.css", "-o", layerOutput);
      layered = readFileSync(layerOutput, "utf8");
    } finally {
      rmSync(probeInput, { force: true });
      rmSync(layerInput, { force: true });
    }
  });

  it.each([
    ".bg-surface",
    ".text-on-surface",
    ".bg-brand-yellow",
    ".text-on-brand-yellow",
    ".rounded-card",
    ".p-lg",
    ".max-w-content-max",
    ".w-sidebar-width",
    ".min-h-target-min",
    ".size-icon-md",
    ".text-brand-xl",
    ".text-body-md",
    ".font-mono",
  ])("generates %s", (selector) => {
    expect(hasRule(css, selector)).toBe(true);
  });

  it("emits the dark mode blocks", () => {
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toContain(':root:not([data-theme="light"])');
  });

  it("does not generate the Tailwind default scales from the page", () => {
    expect(hasRule(css, ".p-4")).toBe(false);
    expect(hasRule(css, ".bg-red-500")).toBe(false);
    expect(hasRule(css, ".text-sm")).toBe(false);
  });

  it.each([".p-xs", ".font-bold"])(
    "generates %s when forced with @source inline (positive control)",
    (selector) => {
      expect(hasRule(probe, selector)).toBe(true);
    },
  );

  it.each([".p-4", ".p-0", ".m-0", ".bg-red-500", ".text-sm", ".shadow-md"])(
    "does not generate %s even when forced with @source inline",
    (selector) => {
      expect(hasRule(probe, selector)).toBe(false);
    },
  );

  it("points every url() of the output CSS to an existing file", () => {
    const urls = [...css.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)].map(
      (match) => match[1] ?? "",
    );
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(
        existsSync(resolve(dirname(output), url)),
        `${url} does not exist next to output.css`,
      ).toBe(true);
    }
  });

  it("keeps the dark overrides outside any layer, after the theme layer", () => {
    expect(nestingDepth(layered, '[data-theme="dark"]')).toBe(0);
    const dark = layered.slice(layered.indexOf('\n[data-theme="dark"] {'));
    expect(dark).toMatch(/--color-surface: #[0-9a-f]{6};/);
    expect(layered.indexOf('\n[data-theme="dark"] {')).toBeGreaterThan(
      layered.indexOf("@layer theme {"),
    );
  });
});
