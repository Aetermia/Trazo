import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const featureIndexOnly = {
  message: "Import a feature only through its public index.ts (spec section 4).",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "supabase/**",
  ]),
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Spec section 6: hard code rules enforced by CI
      "max-lines": ["error", { max: 200 }],
      "max-lines-per-function": ["error", { max: 30 }],
      "max-params": ["error", 3],
      "max-depth": ["error", 2],
      "complexity": ["error", 8],
      "no-nested-ternary": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-console": "error",
    },
  },
  {
    // Feature layer: may import shared and other features only via their barrels.
    files: ["src/features/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*/*", "@/features/*/*/*"], ...featureIndexOnly },
            { group: ["@/app/**"], message: "Features never import from the app layer." },
            { group: ["@/shared/*/*", "@/shared/*/*/*", "!@/shared/lib/env"], message: "Import shared code via its index.ts barrel." },
          ],
        },
      ],
    },
  },
  {
    // domain/ is pure: no IO, no React, no Supabase (spec section 4).
    files: ["src/features/*/domain/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*", "@/features/*/*", "@/features/*/*/*"], message: "domain/ may not import from features, including its own feature barrel." },
            { group: ["@/app/**"], message: "domain/ is pure: no app imports." },
            { group: ["@supabase/*", "@supabase/ssr", "react", "react-dom"], message: "domain/ is pure: no IO, no React, no Supabase." },
            { group: ["@/shared/*/*", "@/shared/*/*/*", "!@/shared/lib/env"], message: "Import shared code via its index.ts barrel." },
          ],
        },
      ],
    },
  },
  {
    // App layer: compose only; reaches features and shared via barrels.
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/*/*", "@/features/*/*/*"], ...featureIndexOnly },
            { group: ["@/shared/*/*", "@/shared/*/*/*", "!@/shared/lib/env"], message: "Import shared code via its index.ts barrel." },
          ],
        },
      ],
    },
  },
  {
    // Tests describe behavior in suites; the function-size rule targets code.
    files: ["**/*.test.{ts,tsx}"],
    rules: { "max-lines-per-function": "off" },
  },
  {
    // Shared layer: the bottom of the dependency graph.
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["@/features/**", "@/app/**"], message: "shared/ never imports from features or app." },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
