import fs from "node:fs/promises";
import path from "node:path";

export class ReportStore<T = unknown> {
  constructor(private readonly filePath: string) {}

  async append(record: T): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    await fs.appendFile(this.filePath, JSON.stringify(record) + "\n", "utf-8");
  }

  async list(limit = 100): Promise<T[]> {
    let content: string;
    try {
      content = await fs.readFile(this.filePath, "utf-8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw err;
    }

    const records: T[] = [];
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      records.push(JSON.parse(trimmed) as T);
    }

    if (limit <= 0) return [];
    return records.slice(-limit);
  }

  close(): void {
    // noop
  }
}
