import Database from "better-sqlite3";
export class LongTermMemory {
  private db: Database.Database;
  constructor(filename: string) {
    this.db = new Database(filename);
    this.db.exec("CREATE TABLE IF NOT EXISTS memory (id TEXT PRIMARY KEY, body TEXT NOT NULL, created_at TEXT NOT NULL)");
  }
  save(id: string, body: string): void {
    this.db.prepare("INSERT OR REPLACE INTO memory (id, body, created_at) VALUES (?, ?, ?)").run(id, body, new Date().toISOString());
  }
  search(term: string, limit = 10): Array<{ id: string; body: string }> {
    return this.db.prepare("SELECT id, body FROM memory WHERE body LIKE ? ORDER BY created_at DESC LIMIT ?").all(`%${term}%`, limit) as Array<{ id: string; body: string }>;
  }
  close(): void { this.db.close(); }
}
