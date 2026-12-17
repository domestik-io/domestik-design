import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const read = (relative: string): Buffer =>
  readFileSync(new URL(relative, import.meta.url));

// The package ships its own copy so the npm tarball carries the license; it must not drift.
it("keeps the package LICENSE identical to the root one", () => {
  const root = read("../../../LICENSE");
  const copy = read("../LICENSE");
  expect(copy.equals(root)).toBe(true);
});
