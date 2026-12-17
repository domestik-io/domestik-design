import { mkdir, writeFile } from "node:fs/promises";
import { checkDist, DEFAULT_DIST_DIR, generateFiles } from "../src/generate.js";

if (process.argv.includes("--check")) {
  const stale = await checkDist(DEFAULT_DIST_DIR);
  if (stale.length > 0) {
    console.error(
      `dist/ is out of date: ${stale.join(", ")}. Run "pnpm --filter @domestik-io/tokens generate" and commit.`,
    );
    process.exit(1);
  }
  console.log("dist/ is up to date");
} else {
  await mkdir(DEFAULT_DIST_DIR, { recursive: true });
  for (const [name, content] of Object.entries(await generateFiles())) {
    await writeFile(new URL(name, DEFAULT_DIST_DIR), content);
  }
  console.log("dist/ generated");
}
