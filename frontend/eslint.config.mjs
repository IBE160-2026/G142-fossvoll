import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const DEXIE_ONLY_IN_DATA = "Only src/data may use Dexie. Go through a repository in src/data.";
// dexie, dexie-react-hooks and their subpaths, as an esquery regex on a string literal.
const DEXIE_SOURCE = "/^dexie(-react-hooks)?(\\u002F|$)/";

const RULES_ARE_PURE = "src/rules is pure: import only @/content and other rules, never src/data, src/features or src/app.";
const DEXIE_PATHS = [
  { name: "dexie", message: DEXIE_ONLY_IN_DATA },
  { name: "dexie-react-hooks", message: DEXIE_ONLY_IN_DATA },
];
const DEXIE_PATTERNS = [{ group: ["dexie/*", "dexie-react-hooks/*"], message: DEXIE_ONLY_IN_DATA }];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Layer boundary: src/data is the only code that touches Dexie
  // (src/data/dexie-boundary.test.ts proves this fires).
  {
    files: ["**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}"],
    ignores: ["src/data/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "dexie", message: DEXIE_ONLY_IN_DATA },
            { name: "dexie-react-hooks", message: DEXIE_ONLY_IN_DATA },
          ],
          patterns: [{ group: ["dexie/*", "dexie-react-hooks/*"], message: DEXIE_ONLY_IN_DATA }],
        },
      ],
      // The same for `import("dexie")` and `require("dexie")`.
      "no-restricted-syntax": [
        "error",
        { selector: `ImportExpression[source.value=${DEXIE_SOURCE}]`, message: DEXIE_ONLY_IN_DATA },
        {
          selector: `CallExpression[callee.name="require"][arguments.0.value=${DEXIE_SOURCE}]`,
          message: DEXIE_ONLY_IN_DATA,
        },
      ],
    },
  },
  // Layer boundary: src/rules stays pure (this block restates the Dexie ban, since a later
  // `no-restricted-imports` replaces the one above; src/data/dexie-boundary.test.ts proves it fires).
  {
    files: ["src/rules/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: DEXIE_PATHS,
          patterns: [
            ...DEXIE_PATTERNS,
            {
              group: ["**/data", "**/data/**", "**/features", "**/features/**", "**/app", "**/app/**"],
              message: RULES_ARE_PURE,
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
