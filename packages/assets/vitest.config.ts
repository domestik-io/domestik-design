import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "assets",
    include: ["test/**/*.test.ts"],
    // The tests inspect `dist/`, which is git-ignored: build it once, also from a clean checkout.
    globalSetup: ["test/build.setup.ts"],
    testTimeout: 30_000,
  },
});
