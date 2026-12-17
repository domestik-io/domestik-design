import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("packs the brand license and dist, and no source", () => {
  const cwd = fileURLToPath(new URL("../", import.meta.url));
  const out = execFileSync(
    "npm",
    ["pack", "--dry-run", "--json", "--ignore-scripts"],
    {
      cwd,
      encoding: "utf8",
    },
  );
  const [pack] = JSON.parse(out) as [{ files: { path: string }[] }];
  const files = pack.files.map((file) => file.path);
  expect(files).toContain("LICENSE-BRAND");
  expect(files).toContain("dist/fonts.css");
  expect(files).toContain("dist/favicon/favicon.ico");
  expect(files.filter((file) => file.startsWith("src/"))).toEqual([]);
});
