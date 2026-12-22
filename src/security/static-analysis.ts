import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export type StaticFinding = {
  path: string;
  name: string;
  size: number;
  sha256: string;
  entropy: number;
  isExecutableLike: boolean;
  isBlockedName: boolean;
  suspicious: string[];
  score: number;
  recommendation: "allow" | "review" | "quarantine";
};

const EXEC_EXT = new Set([".exe", ".dll", ".sys", ".scr", ".bat", ".cmd", ".ps1", ".vbs", ".js", ".msi", ".com", ".jar"]);
const BLOCKED_NAMES = new Set(["autorun.inf", "desktop.ini"]);

export function shannonEntropy(bytes: Uint8Array): number {
  if (!bytes.length) return 0;
  const freq = new Array<number>(256).fill(0);
  for (const b of bytes) freq[b] = (freq[b] ?? 0) + 1;
  let ent = 0;
  for (const c of freq) {
    if (!c) continue;
    const p = c / bytes.length;
    ent -= p * Math.log2(p);
  }
  return +ent.toFixed(4);
}

function hasMz(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x4d && bytes[1] === 0x5a; // MZ
}

export async function analyzeFile(filePath: string, maxBytes = 5 * 1024 * 1024): Promise<StaticFinding> {
  const stat = await fs.stat(filePath);
  if (!stat.isFile()) throw new Error("Not a file");
  const name = path.basename(filePath);
  const ext = path.extname(name).toLowerCase();
  const lower = name.toLowerCase();
  const isBlockedName = BLOCKED_NAMES.has(lower);

  // Defensive: avoid reading huge files into memory. Do not read full bytes.
  if (stat.size > maxBytes) {
    const suspicious: string[] = ["too_large"];
    if (isBlockedName) suspicious.push("blocked_name");
    if (EXEC_EXT.has(ext)) suspicious.push("executable_extension");
    return {
      path: filePath,
      name,
      size: stat.size,
      sha256: "",
      entropy: 0,
      isExecutableLike: EXEC_EXT.has(ext),
      isBlockedName,
      suspicious,
      score: 30,
      recommendation: "review"
    };
  }

  const bytes = new Uint8Array(await fs.readFile(filePath));
  const sha256 = crypto.createHash("sha256").update(bytes).digest("hex");
  const entropy = shannonEntropy(bytes);
  const suspicious: string[] = [];
  if (isBlockedName) suspicious.push("blocked_name");
  if (hasMz(bytes)) suspicious.push("pe_mz_header");
  if (EXEC_EXT.has(ext)) suspicious.push("executable_extension");
  if (entropy >= 7.2 && bytes.length > 1024) suspicious.push("high_entropy");
  if (bytes.length === 0) suspicious.push("empty_file");
  // simple URL/IP/script markers (static, no execution)
  const text = Buffer.from(bytes.subarray(0, Math.min(bytes.length, 256 * 1024))).toString("latin1");
  if (/https?:\/\//i.test(text)) suspicious.push("contains_url");
  if (/powershell|cmd\.exe|wscript|rundll32|regsvr32/i.test(text)) suspicious.push("suspicious_command_string");
  if (/autorun/i.test(text)) suspicious.push("contains_autorun_string");
  const score = Math.min(100, suspicious.length * 15 + (entropy >= 7.2 ? 10 : 0));
  const recommendation = isBlockedName || score >= 60 ? "quarantine" : score >= 30 ? "review" : "allow";
  return {
    path: filePath, name, size: stat.size, sha256, entropy,
    isExecutableLike: hasMz(bytes) || EXEC_EXT.has(ext),
    isBlockedName, suspicious, score, recommendation
  };
}

export async function* walkFiles(root: string): AsyncGenerator<string> {
  const entries = await fs.readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) yield* walkFiles(full);
    else if (entry.isFile()) yield full;
  }
}

