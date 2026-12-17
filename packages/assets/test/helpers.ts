import { readFile } from "node:fs/promises";

export const dist = new URL("../dist/", import.meta.url);
export const src = new URL("../src/figma/", import.meta.url);

type ColorTree = Record<string, { $value: { hex: string } }>;

/** Palette read from the DTCG source, so no hex literal lives in this package. */
export async function tokenHex(name: string): Promise<string> {
  const file = new URL(
    "../node_modules/@domestik-io/tokens/tokens/color.light.json",
    import.meta.url,
  );
  const json = JSON.parse(await readFile(file, "utf8")) as { color: ColorTree };
  const hex = json.color[name]?.$value.hex;
  if (hex === undefined) throw new Error(`No color token "${name}"`);
  return normalizeColor(hex);
}

/** Lowercase 6-digit hex, so `#FFF`, `#fff`, `white` and `#ffffff` compare equal. */
export function normalizeColor(value: string): string {
  const color = value.trim().toLowerCase();
  if (color === "white") return `#${"f".repeat(6)}`;
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(color);
  if (short)
    return `#${short
      .slice(1)
      .map((c) => c + c)
      .join("")}`;
  return color;
}
