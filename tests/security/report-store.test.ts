import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ReportStore } from "../../src/security/report-store.js";

describe("ReportStore", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vessie-report-store-"));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("appends and lists records", async () => {
    const file = path.join(tmpDir, "reports.jsonl");
    const store = new ReportStore<{ kind: string; n: number }>(file);

    await store.append({ kind: "a", n: 1 });
    await store.append({ kind: "b", n: 2 });

    const records = await store.list();
    expect(records).toEqual([
      { kind: "a", n: 1 },
      { kind: "b", n: 2 },
    ]);
    store.close();
  });

  it("returns empty array when file does not exist", async () => {
    const store = new ReportStore(path.join(tmpDir, "missing.jsonl"));
    await expect(store.list()).resolves.toEqual([]);
  });

  it("respects limit and returns the most recent records", async () => {
    const file = path.join(tmpDir, "reports.jsonl");
    const store = new ReportStore<number>(file);
    for (let i = 0; i < 5; i++) await store.append(i);

    await expect(store.list(2)).resolves.toEqual([3, 4]);
  });

  it("creates parent directory on append", async () => {
    const file = path.join(tmpDir, "nested", "dir", "reports.jsonl");
    const store = new ReportStore<{ ok: boolean }>(file);

    await store.append({ ok: true });

    await expect(store.list()).resolves.toEqual([{ ok: true }]);
  });
});
