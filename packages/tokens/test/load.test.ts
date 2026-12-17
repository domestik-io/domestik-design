import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { generateFiles } from "../src/generate.js";
import { loadValidatedTokens } from "../src/load.js";

const realTokens = new URL("../tokens/", import.meta.url);
let temp: string;

beforeEach(async () => {
  temp = await mkdtemp(join(tmpdir(), "tokens-src-"));
  await cp(realTokens, temp, { recursive: true });
  const path = join(temp, "dimension.json");
  const tree = JSON.parse(await readFile(path, "utf8")) as {
    spacing: { xs: { $value: { unit: string } } };
  };
  tree.spacing.xs.$value.unit = "furlong";
  await writeFile(path, JSON.stringify(tree));
});

afterEach(async () => {
  await rm(temp, { recursive: true, force: true });
});

describe("validation gate", () => {
  const dir = () => pathToFileURL(`${temp}/`);

  it("rejects invalid sources with the validation messages", async () => {
    await expect(loadValidatedTokens(dir())).rejects.toThrow(
      /dimension: spacing\.xs: unit must be "px" or "rem"/,
    );
  });

  it("aborts generation instead of rendering", async () => {
    await expect(generateFiles(dir())).rejects.toThrow(/Invalid token sources/);
  });
});
