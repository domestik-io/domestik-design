import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (relative: string): Buffer =>
  readFileSync(new URL(relative, import.meta.url));

// The package ships its own copy so the npm tarball carries the license; it must not drift.
it("keeps the package LICENSE-BRAND identical to the root one", () => {
  const root = read("../../../LICENSE-BRAND");
  const copy = read("../LICENSE-BRAND");
  expect(copy.equals(root)).toBe(true);
});
