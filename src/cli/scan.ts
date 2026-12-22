import fs from "node:fs/promises";
import path from "node:path";
import { analyzeFile, walkFiles, type StaticFinding } from "../security/static-analysis.js";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
function has(name: string): boolean { return process.argv.includes(name); }

async function main() {
  const target = arg("--path") ?? process.cwd();
  const jsonl = arg("--out");
  const onlyExec = has("--executables-only");
  const findings: StaticFinding[] = [];
  for await (const file of walkFiles(target)) {
    try {
      const f = await analyzeFile(file);
      if (onlyExec && !f.isExecutableLike) continue;
      findings.push(f);
      const mark = f.recommendation === "quarantine" ? "[QUARANTINE]" : f.recommendation === "review" ? "[REVIEW]" : "[OK]";
      console.log(`${mark} score=${f.score} ${f.name} sha256=${f.sha256}`);
    } catch (e) {
      console.error(`[ERROR] ${file}: ${String(e)}`);
    }
  }
  const summary = {
    scanned: findings.length,
    quarantine: findings.filter(f => f.recommendation === "quarantine").length,
    review: findings.filter(f => f.recommendation === "review").length,
    allow: findings.filter(f => f.recommendation === "allow").length,
  };
  if (jsonl) {
    await fs.mkdir(path.dirname(path.resolve(jsonl)), { recursive: true });
    const lines = findings.map(f => JSON.stringify(f)).join("\n") + (findings.length ? "\n" : "");
    await fs.writeFile(jsonl, lines, "utf8");
    console.log(`JSONL salvo em: ${path.resolve(jsonl)}`);
  }
  console.log("Resumo:", JSON.stringify(summary));
  console.log("NOTA: analise estatica apenas. nao executa arquivos. nao bloqueia o SO globalmente.");
}

main().catch((e) => { console.error(e); process.exit(1); });
