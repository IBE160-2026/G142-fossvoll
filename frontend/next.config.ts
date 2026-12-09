import path from "node:path";
import type { NextConfig } from "next";
import { withSerwist } from "@serwist/turbopack";

// The repo root holds `content/`, which the app imports. Turbopack only
// resolves files inside its root, and standalone tracing must use the same root.
const repoRoot = path.join(import.meta.dirname, "..");

// No `cacheComponents`/`partialPrefetching`: Serwist's Turbopack route (`force-static`)
// only supports apps without Cache Components, and the shell is client-rendered anyway.
const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: repoRoot,
  turbopack: {
    root: repoRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Adds esbuild/esbuild-wasm (which bundle src/sw.ts) to `serverExternalPackages`.
export default withSerwist(nextConfig);
