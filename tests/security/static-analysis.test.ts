import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { analyzeFile } from "../../src/security/static-analysis.js";

describe("static analysis (defensive, read-only)", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "vessie-static-"));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("detects autorun.inf as blocked name", async () => {
    const file = path.join(tmpDir, "autorun.inf");
    await fs.writeFile(file, "[autorun]\nopen=setup.exe\n", "utf8");

    const finding = await analyzeFile(file);

    expect(finding.name.toLowerCase()).toBe("autorun.inf");
    expect(finding.isBlockedName).toBe(true);
    expect(finding.suspicious).toContain("blocked_name");
    expect(finding.recommendation).toBe("quarantine");
  });

  it("detects MZ header (PE signature) without executing file", async () => {
    // Synthetic bytes: MZ header + harmless padding (not a runnable program).
    const bytes = Buffer.alloc(128, 0);
    bytes[0] = 0x4d; // M
    bytes[1] = 0x5a; // Z
    const file = path.join(tmpDir, "sample.bin");
    await fs.writeFile(file, bytes);

    const finding = await analyzeFile(file);

    expect(finding.suspicious).toContain("pe_mz_header");
    expect(finding.isExecutableLike).toBe(true);
  });

  it("detects high-entropy buffer", async () => {
    // Random bytes are high entropy; size > 1024 triggers the heuristic.
    const bytes = crypto.randomBytes(2048);
    const file = path.join(tmpDir, "random.bin");
    await fs.writeFile(file, bytes);

    const finding = await analyzeFile(file);

    expect(finding.entropy).toBeGreaterThanOrEqual(7.2);
    expect(finding.suspicious).toContain("high_entropy");
  });

  it("respects maxBytes and does not read full bytes for oversized files", async () => {
    const file = path.join(tmpDir, "big.bin");
    await fs.writeFile(file, Buffer.alloc(1024, 0x41)); // 1024 bytes

    const finding = await analyzeFile(file, 512);

    expect(finding.size).toBe(1024);
    expect(finding.suspicious).toContain("too_large");
    expect(finding.recommendation).toBe("review");
    // No full read => hash/entropy not computed from content.
    expect(finding.sha256).toBe("");
    expect(finding.entropy).toBe(0);
  });

  it("throws cleanly for missing file (stat error not swallowed)", async () => {
    const missing = path.join(tmpDir, "does-not-exist.bin");
    await expect(analyzeFile(missing)).rejects.toThrow();
  });
});
