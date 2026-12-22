import { describe, it, expect } from "vitest";
import { contentId } from "../../src/storage/content-addressing.js";
describe("content addressing", () => {
  it("is deterministic", () => {
    expect(contentId(Buffer.from("hello"))).toBe(contentId(Buffer.from("hello")));
  });
  it("changes when bytes change", () => {
    expect(contentId(Buffer.from("a"))).not.toBe(contentId(Buffer.from("b")));
  });
});
