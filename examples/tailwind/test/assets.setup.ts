import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// `pnpm build` orders the assets before this example (workspace dependency). A bare
// `vitest run` does not, so build the assets here when `dist/` is missing.
export function setup(): void {
  const assets = fileURLToPath(
    new URL("../../../packages/assets/", import.meta.url),
  );
  if (existsSync(`${assets}dist/fonts.css`)) return;
  execFileSync(process.execPath, ["--import", "tsx", "scripts/build.ts"], {
    cwd: assets,
    stdio: "inherit",
  });
}
