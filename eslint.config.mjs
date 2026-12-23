// @ts-check
import astro from "eslint-plugin-astro";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["dist/", ".astro/", ".claude/", "playwright-report/", "test-results/"]),
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // Vorgabe aus tsconfig (noPropertyAccessFromIndexSignature) hat Vorrang.
      "@typescript-eslint/dot-notation": "off",
    },
  },
  {
    files: ["src/scripts/**/*.ts"],
    languageOptions: { globals: globals.browser },
  },
  astro.configs.recommended,
  astro.configs["jsx-a11y-strict"],
  {
    files: ["**/*.astro"],
    rules: {
      // Safari entfernt die Listen-Semantik bei `list-style: none`; `role="list"` stellt sie wieder her.
      "astro/jsx-a11y/no-redundant-roles": ["error", { ul: ["list"], ol: ["list"] }],
      // Scrollbare Bereiche müssen per Tastatur erreichbar sein.
      "astro/jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["region"], tags: ["main"] }],
      // `autofocus` wird nur in modalen Dialogen genutzt und legt dort den Startfokus fest.
      "astro/jsx-a11y/no-autofocus": "off",
    },
  },
);
