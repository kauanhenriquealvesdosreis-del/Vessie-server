import { randomUUID } from "node:crypto";

export type TransferState = "pending" | "discovering" | "connecting" | "transferring" | "paused" | "verifying" | "completed" | "failed" | "cancelled";

export interface TransferRecord {
  id: string;
  peerId: string;
  contentId: string;
  totalBytes: number;
  transferredBytes: number;
  totalBlocks: number;
  completedBlocks: number;
  speedBps: number;
  state: TransferState;
  attempts: number;
  createdAt: string;
  updatedAt: string;
  error?: string;
}

export class TransferManager {
  private items = new Map<string, TransferRecord>();

  create(input: { peerId: string; contentId: string; totalBytes: number; totalBlocks: number }): TransferRecord {
    const now = new Date().toISOString();
    const rec: TransferRecord = {
      id: randomUUID(), peerId: input.peerId, contentId: input.contentId,
      totalBytes: input.totalBytes, transferredBytes: 0, totalBlocks: input.totalBlocks, completedBlocks: 0,
      speedBps: 0, state: "pending", attempts: 0, createdAt: now, updatedAt: now,
    };
    this.items.set(rec.id, rec);
    return rec;
  }

  get(id: string) { return this.items.get(id); }
  list() { return [...this.items.values()].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)); }

  update(id: string, patch: Partial<Omit<TransferRecord, "id" | "createdAt">>): TransferRecord {
    const cur = this.items.get(id);
    if (!cur) throw new Error("transfer_not_found");
    const next = { ...cur, ...patch, updatedAt: new Date().toISOString() };
    this.items.set(id, next);
    return next;
  }

  markProgress(id: string, completedBlocks: number, transferredBytes: number, speedBps: number) {
    return this.update(id, { state: "transferring", completedBlocks, transferredBytes, speedBps, attempts: (this.get(id)?.attempts ?? 0) });
  }
  pause(id: string) { return this.update(id, { state: "paused" }); }
  resume(id: string) { return this.update(id, { state: "discovering" }); }
  complete(id: string) { const cur = this.get(id); return this.update(id, { state: "completed", completedBlocks: cur?.totalBlocks ?? 0, transferredBytes: cur?.totalBytes ?? 0, speedBps: 0 }); }
  fail(id: string, error: string) { const cur = this.get(id); return this.update(id, { state: "failed", error, attempts: (cur?.attempts ?? 0) + 1 }); }
  cancel(id: string) { return this.update(id, { state: "cancelled", speedBps: 0 }); }
}
