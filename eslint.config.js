import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "runtime/", "dist/", "app/static/vendor/", "app/static/ui/"] },
  js.configs.recommended,
  {
    files: ["frontend/**/*.{js,jsx}"],
    languageOptions: { ecmaVersion: 2024, sourceType: "module", parserOptions: { ecmaFeatures: { jsx: true } }, globals: globals.browser },
    rules: {
      "no-unused-vars": ["error", { args: "after-used", argsIgnorePattern: "^_", caughtErrors: "none", ignoreRestSiblings: true }],
    },
  },
  {
    files: ["scripts/**/*.mjs", "eslint.config.js", "vite.config.js"],
    languageOptions: { ecmaVersion: 2024, sourceType: "module", globals: { ...globals.node, ...globals.browser } },
  },
];
