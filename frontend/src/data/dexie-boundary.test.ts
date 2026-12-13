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

  it.each([
    ['import type { Workout } from "@/data/db";', "src/rules/fixture.ts"],
    ['import { usePlan } from "@/data/plan";', "src/rules/fixture.ts"],
    ['import { PlanView } from "@/features/plan/PlanView";', "src/rules/fixture.ts"],
    ['import { documentTitle } from "@/app/document-title";', "src/rules/fixture.ts"],
    ['import { db } from "../data/db";', "src/rules/fixture.ts"],
  ])("keeps src/rules pure: %s", async (code, file) => {
    const messages = await restrictedImports(code, file);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("src/rules is pure");
  }, 30_000);

  it("lets src/rules import @/content and other rules, and src/data import rules", async () => {
    expect(await restrictedImports('import { content } from "@/content";', "src/rules/fixture.ts")).toEqual([]);
    expect(await restrictedImports('import { isoWeek } from "./iso-week";', "src/rules/fixture.ts")).toEqual([]);
    expect(await restrictedImports('import { isoWeek } from "@/rules/iso-week";', "src/data/fixture.ts")).toEqual([]);
  }, 30_000);

  it("still bans Dexie in src/rules", async () => {
    const messages = await restrictedImports('import { Dexie } from "dexie";', "src/rules/fixture.ts");
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain("Only src/data may use Dexie");
  }, 30_000);
});
