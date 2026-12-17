import { access, readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { dist } from "./helpers.js";

const css = await readFile(new URL("fonts.css", dist), "utf8");

describe("fonts.css", () => {
  it("points every url() to an existing file", async () => {
    const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map(
      ([, url]) => url ?? "",
    );
    expect(urls).toHaveLength(4);
    for (const url of urls) {
      await expect(
        access(new URL(url, new URL("fonts.css", dist))),
      ).resolves.toBeUndefined();
    }
  });

  it("declares exactly the Inter and JetBrains Mono families", () => {
    const families = new Set(
      [...css.matchAll(/font-family:\s*"([^"]+)"/g)].map(
        ([, family]) => family,
      ),
    );
    expect([...families].sort()).toEqual(["Inter", "JetBrains Mono"]);
  });

  it("is variable, swapped, and carries unicode-range", () => {
    expect(css.match(/font-display: swap;/g)).toHaveLength(4);
    expect(css.match(/unicode-range: U\+/g)).toHaveLength(4);
    expect(css).toMatch(/font-weight: \d+ \d+;/);
  });
});

it.each(["Inter-OFL.txt", "JetBrainsMono-OFL.txt"])(
  "%s is the OFL text",
  async (file) => {
    const text = await readFile(new URL(`fonts/${file}`, dist), "utf8");
    expect(text).toContain("SIL Open Font License");
  },
);
