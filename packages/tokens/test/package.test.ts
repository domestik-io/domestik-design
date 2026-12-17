import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("packs the theme, the module, the types, the license and the readme, and no source", () => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const out = execFileSync(
    "npm",
    ["pack", "--dry-run", "--json", "--ignore-scripts"],
    { cwd, encoding: "utf8" },
  );
  const [pack] = JSON.parse(out) as [{ files: { path: string }[] }];
  const files = pack.files.map((file) => file.path);
  for (const expected of [
    "dist/theme.css",
    "dist/index.js",
    "dist/index.d.ts",
    "LICENSE",
    "README.md",
    "package.json",
  ]) {
    expect(files).toContain(expected);
  }
  expect(files.filter((file) => file.startsWith("src/"))).toEqual([]);
});
