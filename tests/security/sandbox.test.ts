import { describe, it, expect } from "vitest";
import { assertSafeFilename, assertWithinRoot } from "../../src/security/sandbox.js";

describe("sandbox filename policy", () => {
  it("blocks autorun.inf case-insensitively", () => {
    expect(() => assertSafeFilename("AuToRuN.InF")).toThrow();
  });
  it("accepts ordinary file names", () => {
    expect(assertSafeFilename("photo.png")).toBe("photo.png");
  });
  it("rejects path traversal", () => {
    expect(() => assertWithinRoot("/tmp/root", "/tmp/other/file")).toThrow();
  });
});
