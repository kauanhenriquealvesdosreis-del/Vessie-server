import fs from "node:fs/promises";
import path from "node:path";
import { contentId } from "./content-addressing.js";
import { assertSafeFilename } from "../security/sandbox.js";

export interface StoredContent {
  id: string; name: string; size: number; storedAt: string; status: "available" | "quarantined";
}
export class LocalCache {
  constructor(private readonly directory: string, private readonly maxBytes: number) {}
  private filePath(id: string): string {
    const hex = id.replace(/^sha256:/, "");
    if (!/^[a-f0-9]{64}$/.test(hex)) throw new Error("Identificador de conteúdo inválido");
    return path.join(this.directory, hex);
  }
  async put(name: string, bytes: Buffer): Promise<StoredContent> {
    const safeName = assertSafeFilename(name);
    if (bytes.length > this.maxBytes) throw new Error("Arquivo excede o limite configurado");
    const id = contentId(bytes);
    const target = this.filePath(id);
    await fs.mkdir(this.directory, { recursive: true });
    try { await fs.access(target); } catch { await fs.writeFile(target, bytes, { flag: "wx" }); }
    return { id, name: safeName, size: bytes.length, storedAt: new Date().toISOString(), status: "available" };
  }
  async get(id: string): Promise<Buffer> {
    const bytes = await fs.readFile(this.filePath(id));
    if (contentId(bytes) !== id) throw new Error("Falha de integridade: hash não confere");
    return bytes;
  }
  async has(id: string): Promise<boolean> {
    try { await fs.access(this.filePath(id)); return true; } catch { return false; }
  }
}
