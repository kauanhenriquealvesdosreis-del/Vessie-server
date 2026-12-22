export interface ContextEntry { id: string; text: string; createdAt: string; tags: string[]; }
export class ContextStore {
  private entries: ContextEntry[] = [];
  add(text: string, tags: string[] = []): ContextEntry {
    const entry = { id: crypto.randomUUID(), text, tags, createdAt: new Date().toISOString() };
    this.entries.push(entry); return entry;
  }
  recent(limit = 20): ContextEntry[] { return this.entries.slice(-Math.max(1, Math.min(limit, 100))); }
}
