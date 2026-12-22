import { describe, it, expect } from "vitest";
import { TransferManager } from "../../src/storage/transfer-manager.js";

describe("TransferManager", () => {
  it("creates and completes a transfer", () => {
    const tm = new TransferManager();
    const t = tm.create({ peerId: "p1", contentId: "sha256:abc", totalBytes: 100, totalBlocks: 2 });
    expect(t.state).toBe("pending");
    tm.markProgress(t.id, 1, 50, 10);
    expect(tm.get(t.id)?.state).toBe("transferring");
    tm.complete(t.id);
    const done = tm.get(t.id)!;
    expect(done.state).toBe("completed");
    expect(done.transferredBytes).toBe(100);
  });

  it("pause/resume/fail/cancel", () => {
    const tm = new TransferManager();
    const t = tm.create({ peerId: "p2", contentId: "sha256:def", totalBytes: 10, totalBlocks: 1 });
    tm.pause(t.id); expect(tm.get(t.id)?.state).toBe("paused");
    tm.resume(t.id); expect(tm.get(t.id)?.state).toBe("discovering");
    tm.fail(t.id, "boom"); expect(tm.get(t.id)?.state).toBe("failed");
    tm.cancel(t.id); expect(tm.get(t.id)?.state).toBe("cancelled");
  });
});
