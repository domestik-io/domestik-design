import { cpSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The Tailwind CLI does not rewrite `url()` of imported CSS, so output.css still points to
// `./fonts/...`. Copy the fonts next to it. The path comes from the package exports.
const fontsCss = fileURLToPath(
  import.meta.resolve("@domestik-io/assets/fonts.css"),
);
const target = fileURLToPath(new URL("../dist/fonts", import.meta.url));

rmSync(target, { recursive: true, force: true });
cpSync(join(dirname(fontsCss), "fonts"), target, { recursive: true });
