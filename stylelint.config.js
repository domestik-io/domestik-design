const tailwindAtRules = [
  "theme",
  "custom-variant",
  "utility",
  "source",
  "plugin",
  "config",
  "reference",
  "import",
  "tailwind",
];

export default {
  extends: ["stylelint-config-standard"],
  rules: {
    "declaration-no-important": true,
    "at-rule-disallowed-list": ["apply"],
    "color-no-hex": true,
    "at-rule-no-unknown": [true, { ignoreAtRules: tailwindAtRules }],
    "at-rule-no-deprecated": [true, { ignoreAtRules: tailwindAtRules }],
  },
  overrides: [
    {
      // Token values are the one place hex colors may live.
      files: ["packages/tokens/**/*.css"],
      rules: { "color-no-hex": null },
    },
  ],
  ignoreFiles: ["**/node_modules/**", "**/dist/**", "!packages/tokens/dist/**"],
};
