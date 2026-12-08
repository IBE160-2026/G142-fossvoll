import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

// Lints fixtures against the real eslint.config.mjs: only src/data may import Dexie.
const eslint = new ESLint({ cwd: path.resolve(import.meta.dirname, "../..") });

async function restrictedImports(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages
    .filter((m) => m.ruleId === "no-restricted-imports" || m.ruleId === "no-restricted-syntax")
    .map((m) => m.message);
}

describe("Dexie import boundary", () => {
  it.each([
    ['import { Dexie } from "dexie";', "src/features/app/fixture.ts"],
    ['import { useLiveQuery } from "dexie-react-hooks";', "src/app/fixture.tsx"],
    ['import type { Table } from "dexie";', "src/rules/fixture.ts"],
    ['import { liveQuery } from "dexie/dist/dexie.mjs";', "src/sync/fixture.ts"],
    ['export const load = () => import("dexie");', "src/features/app/fixture.ts"],
    ['export const load = () => import("dexie-react-hooks/dist/dexie-react-hooks.mjs");', "src/app/fixture.ts"],
    ['const { Dexie } = require("dexie");', "src/features/app/fixture.cjs"],
    ['const hooks = require("dexie-react-hooks");', "scripts/fixture.cjs"],
  ])("fails outside src/data: %s in %s", async (code, file) => {
    const messages = await restrictedImports(code, file);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("Only src/data may use Dexie");
  }, 30_000);

  it("allows Dexie inside src/data", async () => {
    expect(await restrictedImports('import { Dexie } from "dexie";', "src/data/fixture.ts")).toEqual([]);
    expect(await restrictedImports('export const load = () => import("dexie");', "src/data/fixture.ts")).toEqual([]);
  }, 30_000);

  it("does not flag look-alike packages", async () => {
    expect(await restrictedImports('export const load = () => import("dexied");', "src/app/fixture.ts")).toEqual([]);
  }, 30_000);
});
