import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const DEXIE_ONLY_IN_DATA = "Only src/data may use Dexie. Go through a repository in src/data.";
// dexie, dexie-react-hooks and their subpaths, as an esquery regex on a string literal.
const DEXIE_SOURCE = "/^dexie(-react-hooks)?(\\u002F|$)/";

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
