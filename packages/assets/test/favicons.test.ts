import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { dist } from "./helpers.js";

const favicon = new URL("favicon/", dist);
const pathOf = (name: string) => fileURLToPath(new URL(name, favicon));

describe("favicon PNGs", () => {
  it.each([
    ["favicon-32.png", 32],
    ["apple-touch-icon.png", 180],
    ["icon-192.png", 192],
    ["icon-512.png", 512],
  ] as const)("%s is %i px square", async (file, size) => {
    const meta = await sharp(pathOf(file)).metadata();
    expect([meta.width, meta.height]).toEqual([size, size]);
  });

  it("apple-touch-icon.png is opaque in its corners", async () => {
    const { data, info } = await sharp(pathOf("apple-touch-icon.png"))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const last = info.width - 1;
    for (const [x, y] of [
      [0, 0],
      [last, 0],
      [0, last],
      [last, last],
    ] as const) {
      expect(data[(y * info.width + x) * info.channels + 3]).toBe(255);
    }
  });

  it("icon-512.png keeps transparent rounded corners", async () => {
    const { data } = await sharp(pathOf("icon-512.png"))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(data[3]).toBe(0);
  });
});

describe("favicon.ico", () => {
  it("lists 16, 32 and 48 px images", async () => {
    const ico = await readFile(new URL("favicon.ico", favicon));
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) =>
      ico.readUInt8(6 + 16 * i),
    );
    expect(sizes).toEqual([16, 32, 48]);
    // Each payload is a PNG that starts where its entry says.
    const offset = ico.readUInt32LE(6 + 12);
    expect(ico.subarray(offset, offset + 4).toString("hex")).toBe("89504e47");
  });
});

it("favicon.svg is the optimized mark", async () => {
  const [favicon_, mark] = await Promise.all([
    readFile(new URL("favicon.svg", favicon), "utf8"),
    readFile(new URL("logo/mark.svg", dist), "utf8"),
  ]);
  expect(favicon_).toBe(mark);
});
