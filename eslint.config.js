import htmlParser from "@html-eslint/parser";
import betterTailwind from "eslint-plugin-better-tailwindcss";
import tseslint from "typescript-eslint";

// Hex colors belong to packages/tokens only: everywhere else a color must come from a token.
const hexColor = "#[0-9a-fA-F]{3,8}\\b";
const noHexColor = {
  "no-restricted-syntax": [
    "error",
    {
      selector: `Literal[value=/${hexColor}/]`,
      message: "No hex color outside packages/tokens: use a token.",
    },
    {
      selector: `TemplateElement[value.raw=/${hexColor}/]`,
      message: "No hex color outside packages/tokens: use a token.",
    },
  ],
};

// Only the classes generated from the Figma tokens are allowed: the theme resets make
// `no-unknown-classes` reject the Tailwind defaults, the restricted patterns cover the rest.
const tailwindRules = {
  "better-tailwindcss/no-unknown-classes": "error",
  "better-tailwindcss/no-duplicate-classes": "error",
  "better-tailwindcss/no-conflicting-classes": "error",
  "better-tailwindcss/no-deprecated-classes": "error",
  "better-tailwindcss/enforce-canonical-classes": "error",
  "better-tailwindcss/no-restricted-classes": [
    "error",
    {
      restrict: [
        { pattern: "\\[|\\(", message: "No arbitrary value: use a token." },
        { pattern: "(^|:)!|!$", message: "No important modifier." },
        {
          pattern: "(^|:)dark:",
          message: "No dark: variant: the tokens switch with the theme.",
        },
      ],
    },
  ],
};

// Named exports only: they rename safely and tree-shake. Tools that load a config file by its
// default export are exempted below.
const noDefaultExport = {
  "no-restricted-exports": [
    "error",
    {
      restrictDefaultExports: {
        direct: true,
        named: true,
        defaultFrom: true,
        namedFrom: true,
        namespaceFrom: true,
      },
    },
  ],
};

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "pnpm-lock.yaml",
      // Deliberately off-system classes: linted by the class-lint test, not by `pnpm lint`.
      "examples/tailwind/test/fixtures/**",
    ],
  },
  {
    files: ["**/*.ts"],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: noHexColor,
  },
  {
    files: ["**/*.js"],
    extends: [tseslint.configs.disableTypeChecked],
    rules: noHexColor,
  },
  {
    files: ["**/*.html"],
    languageOptions: { parser: htmlParser },
    plugins: { "better-tailwindcss": betterTailwind },
    settings: {
      // `cwd` is where `tailwindcss` resolves from (the example depends on it, not the root).
      "better-tailwindcss": {
        cwd: "examples/tailwind",
        entryPoint: "src/input.css",
      },
    },
    rules: tailwindRules,
  },
  {
    files: ["**/*.{js,ts}"],
    rules: noDefaultExport,
  },
  {
    // Tools require a default export from their config files.
    files: ["**/*.config.{js,ts}"],
    rules: { "no-restricted-exports": "off" },
  },
  {
    files: ["packages/tokens/**"],
    rules: { "no-restricted-syntax": "off" },
  },
);
