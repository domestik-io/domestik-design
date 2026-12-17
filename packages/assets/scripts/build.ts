import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp, { type Sharp } from "sharp";
import { optimize } from "svgo";
import { buildFonts } from "../src/fonts.js";
import { packIco } from "../src/ico.js";
import { svgoConfig } from "../src/svgo.config.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = path.join(root, "dist");
const require = createRequire(import.meta.url);

const LOGOS = [
  "logo-horizontal-color-on-light",
  "logo-horizontal-color-on-dark",
  "logo-horizontal-mono-navy",
  "logo-horizontal-mono-white",
];
const MARK_SIZE = 28;

// iOS fills transparency with black and applies its own rounded mask, so the touch icon is
// rendered over the brand yellow with square corners. Read from the tokens, never typed.
async function brandYellow(): Promise<string> {
  const tokens = new URL(
    "../node_modules/@domestik-io/tokens/tokens/color.light.json",
    import.meta.url,
  );
  const json = JSON.parse(await readFile(tokens, "utf8")) as {
    color: Record<string, { $value: { hex: string } }>;
  };
  const hex = json.color["brand-yellow"]?.$value.hex;
  if (hex === undefined) throw new Error("brand-yellow token not found");
  return hex;
}

async function optimized(name: string): Promise<string> {
  const source = await readFile(
    path.join(root, "src/figma", `${name}.svg`),
    "utf8",
  );
  return optimize(source, { ...svgoConfig, path: name }).data;
}

function render(svg: string, size: number): Sharp {
  // Density scales the vector so the raster is sharp at the target size, not upscaled.
  const density = Math.ceil((72 * size) / MARK_SIZE);
  return sharp(Buffer.from(svg), { density }).resize(size, size);
}

async function writeLogos(): Promise<string> {
  await mkdir(path.join(dist, "logo"), { recursive: true });
  for (const name of LOGOS) {
    await writeFile(
      path.join(dist, "logo", `${name}.svg`),
      await optimized(name),
    );
  }
  const mark = await optimized("mark");
  await writeFile(path.join(dist, "logo", "mark.svg"), mark);
  return mark;
}

async function writeFavicons(mark: string): Promise<void> {
  const dir = path.join(dist, "favicon");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "favicon.svg"), mark);

  const png = async (size: number) => render(mark, size).png().toBuffer();
  await writeFile(
    path.join(dir, "favicon.ico"),
    packIco(
      await Promise.all(
        [16, 32, 48].map(async (size) => ({ size, data: await png(size) })),
      ),
    ),
  );
  await writeFile(path.join(dir, "favicon-32.png"), await png(32));
  await writeFile(path.join(dir, "icon-192.png"), await png(192));
  await writeFile(path.join(dir, "icon-512.png"), await png(512));

  await writeFile(
    path.join(dir, "apple-touch-icon.png"),
    await render(mark, 180)
      .flatten({ background: await brandYellow() })
      .png()
      .toBuffer(),
  );
}

async function writeFonts(): Promise<void> {
  const fonts = await buildFonts((packageName) =>
    path.dirname(require.resolve(`${packageName}/package.json`)),
  );
  await mkdir(path.join(dist, "fonts"), { recursive: true });
  await writeFile(path.join(dist, "fonts.css"), fonts.css);
  for (const { source, name } of [...fonts.files, ...fonts.licenses]) {
    await copyFile(source, path.join(dist, "fonts", name));
  }
}

await rm(dist, { recursive: true, force: true });
await writeFavicons(await writeLogos());
await writeFonts();
