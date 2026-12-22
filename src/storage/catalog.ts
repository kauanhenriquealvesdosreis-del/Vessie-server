import Database from "better-sqlite3";
export interface CatalogItem { id: string; name: string; size: number; status: string; createdAt: string; }
export class Catalog {
  private db: Database.Database;
  constructor(file: string) {
    this.db = new Database(file);
    this.db.exec(`CREATE TABLE IF NOT EXISTS content (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, size INTEGER NOT NULL,
      status TEXT NOT NULL, created_at TEXT NOT NULL
    )`);
  }
  add(item: CatalogItem): void {
    this.db.prepare("INSERT OR REPLACE INTO content VALUES (?, ?, ?, ?, ?)").run(item.id, item.name, item.size, item.status, item.createdAt);
  }
  list(): CatalogItem[] {
    return this.db.prepare("SELECT id, name, size, status, created_at as createdAt FROM content ORDER BY created_at DESC").all() as CatalogItem[];
  }
  close(): void { this.db.close(); }
}
