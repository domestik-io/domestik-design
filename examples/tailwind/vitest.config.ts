import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "example-tailwind",
    include: ["test/**/*.test.ts"],
    // The build imports the assets fonts.css, and `dist/` of the assets is git-ignored.
    globalSetup: ["test/assets.setup.ts"],
    testTimeout: 60_000,
  },
});
