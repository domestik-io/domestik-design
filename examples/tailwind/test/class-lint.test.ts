import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../../../", import.meta.url));

const lint = async (file: string): Promise<ESLint.LintResult> => {
  // The fixture is ignored by the repo config: `ignore: false` lints it anyway, with the same rules.
  const eslint = new ESLint({ cwd: root, ignore: false });
  const [result] = await eslint.lintFiles([file]);
  if (!result) throw new Error(`No lint result for ${file}`);
  return result;
};

// One element per line in the fixture; the restricted-class messages do not name the class,
// so a class is matched through its line. `rule` is the rule that must report it.
const forbidden: [cls: string, rule: string][] = [
  // eslint-disable-next-line no-restricted-syntax -- names the forbidden hex class of the fixture
  ["bg-[#ff0000]", "no-restricted-classes"],
  ["p-[13px]", "no-restricted-classes"],
  ["rounded-[3px]", "no-restricted-classes"],
  ["text-[15px]", "no-restricted-classes"],
  // Removed by the theme resets: Tailwind no longer knows them.
  ["p-4", "no-unknown-classes"],
  ["bg-red-500", "no-unknown-classes"],
  ["text-sm", "no-unknown-classes"],
  ["shadow-md", "no-unknown-classes"],
  ["dark:bg-surface", "no-restricted-classes"],
  ["!p-lg", "no-restricted-classes"],
  ["p-(--x)", "no-restricted-classes"],
  ["hover:dark:bg-surface", "no-restricted-classes"],
  ["md:!p-lg", "no-restricted-classes"],
  ["bg-sky", "no-unknown-classes"],
];

const fixture = "examples/tailwind/test/fixtures/forbidden.html";
const fixtureLines = readFileSync(join(root, fixture), "utf8").split("\n");

describe("class lint", () => {
  it.each(forbidden)("rejects %s with %s", async (cls, rule) => {
    const { messages } = await lint(fixture);
    const line = fixtureLines.findIndex((l) => l.includes(`"${cls}"`)) + 1;
    expect(line, `${cls} is missing from the fixture`).toBeGreaterThan(0);
    const rules = messages
      .filter((m) => m.severity === 2 && m.line === line)
      .map((m) => m.ruleId);
    expect(rules).toContain(`better-tailwindcss/${rule}`);
  });

  it("accepts the example page", async () => {
    const { messages } = await lint("examples/tailwind/src/index.html");
    expect(messages).toEqual([]);
  });
});
