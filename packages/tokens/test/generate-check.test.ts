import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkDist, generateFiles } from "../src/generate.js";

const realDist = new URL("../dist/", import.meta.url);
let temp: string;

beforeEach(async () => {
  temp = await mkdtemp(join(tmpdir(), "tokens-dist-"));
  await cp(realDist, temp, { recursive: true });
});

afterEach(async () => {
  await rm(temp, { recursive: true, force: true });
});

describe("check mode", () => {
  it("is ok against the committed dist", async () => {
    expect(await checkDist(realDist)).toEqual([]);
  });

  it("generates the three files", async () => {
    expect(Object.keys(await generateFiles()).sort()).toEqual([
      "index.d.ts",
      "index.js",
      "theme.css",
    ]);
  });

  it("reports a modified file and leaves the real dist untouched", async () => {
    const path = join(temp, "theme.css");
    await writeFile(path, `${await readFile(path, "utf8")}/* drift */\n`);
    expect(await checkDist(temp)).toEqual(["theme.css"]);
    expect(await checkDist(realDist)).toEqual([]);
  });

  it("reports a missing file", async () => {
    await rm(join(temp, "index.js"));
    expect(await checkDist(temp)).toEqual(["index.js"]);
  });
});
