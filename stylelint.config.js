const tailwindAtRules = [
  "theme",
  "custom-variant",
  "utility",
  "source",
  "plugin",
  "reference",
  "import",
  "tailwind",
];

export default {
  extends: ["stylelint-config-standard"],
  rules: {
    "declaration-no-important": true,
    "at-rule-disallowed-list": ["apply", "config"],
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": [
      "rgb",
      "rgba",
      "hsl",
      "hsla",
      "hwb",
      "lab",
      "lch",
      "oklab",
      "oklch",
      "color",
    ],
    "at-rule-no-unknown": [true, { ignoreAtRules: tailwindAtRules }],
    "at-rule-no-deprecated": [true, { ignoreAtRules: tailwindAtRules }],
  },
  overrides: [
    {
      // Tailwind's documented entry syntax is `@import "tailwindcss"`: url() would not resolve packages.
      files: ["examples/tailwind/src/input.css"],
      rules: { "import-notation": "string" },
    },
    {
      // Token values are the one place hex colors may live.
      files: ["packages/tokens/**/*.css"],
      rules: {
        "color-no-hex": null,
        "color-named": null,
        "function-disallowed-list": null,
      },
    },
    {
      // Generated output keeps the source hex verbatim (`#ffffff`) and Tailwind's
      // double-dash sub-properties (`--text-x--line-height`).
      files: ["packages/tokens/dist/theme.css"],
      rules: {
        "color-hex-length": null,
        "custom-property-pattern": "^[a-z][a-z0-9-]*(--[a-z0-9-]+)?(-\\*)?$",
      },
    },
  ],
  ignoreFiles: ["**/node_modules/**", "**/dist/**", "!packages/tokens/dist/**"],
};
