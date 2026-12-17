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

export default tseslint.config(
  { ignores: ["**/dist/**", "**/node_modules/**", "pnpm-lock.yaml"] },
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
    files: ["packages/tokens/**"],
    rules: { "no-restricted-syntax": "off" },
  },
);
