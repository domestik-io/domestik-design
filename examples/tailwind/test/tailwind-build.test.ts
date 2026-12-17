import { execFileSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const src = join(root, "src");
const output = join(root, "dist/output.css");
const probeInput = join(src, "probe.css");
const probeOutput = join(root, "dist/probe.css");

const tailwind = (...args: string[]): void => {
  execFileSync(
    join(root, "node_modules/.bin/tailwindcss"),
    ["--silent", "--cwd", src, ...args],
    {
      cwd: root,
    },
  );
};

// `.p-lg` must match the class and not `.p-lg\:hover` or a longer name.
const hasRule = (css: string, selector: string): boolean =>
  new RegExp(`${selector.replaceAll(".", "\\.")}\\s*[{,:]`).test(css);

describe("Tailwind build with the tokens", () => {
  let css = "";
  let probe = "";

  beforeAll(() => {
    // Same command as `pnpm build`, through npm so that node_modules/.bin is on the PATH.
    execFileSync("npm", ["run", "--silent", "build"], { cwd: root });
    css = readFileSync(output, "utf8");

    // A second build that forces classes the theme resets must have removed.
    writeFileSync(
      probeInput,
      '@import "./input.css";\n@source inline("p-4 bg-red-500 text-sm shadow-md");\n',
    );
    try {
      tailwind("-i", "probe.css", "-o", probeOutput);
      probe = readFileSync(probeOutput, "utf8");
    } finally {
      rmSync(probeInput, { force: true });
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

  it.each([".p-4", ".bg-red-500", ".text-sm", ".shadow-md"])(
    "does not generate %s even when forced with @source inline",
    (selector) => {
      expect(hasRule(probe, selector)).toBe(false);
    },
  );
});
