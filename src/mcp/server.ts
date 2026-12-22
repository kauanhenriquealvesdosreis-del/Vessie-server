import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { LocalCache } from "../storage/local-cache.js";
import { DeepRLEngine } from "../learning/deep-rl-engine.js";
import { LMStudioClient } from "../ai/lmstudio.js";
import { analyzeFile, walkFiles } from "../security/static-analysis.js";
import { ReportStore } from "../security/report-store.js";
import path from "node:path";
import { config } from "../core/config.js";

export function createMcpServer(cache: LocalCache, reports: Array<Record<string, unknown>>) {
  const server = new McpServer({ name: "vessie-nucleo", version: "0.1.0" });
  const risk = new DeepRLEngine();
  const lm = new LMStudioClient();
  const store = new ReportStore(path.join(config.dataDir, "reports.jsonl"));

  server.tool("vessie_status", "Retorna o status basico do nucleo local.", {}, async () => ({
    content: [{ type: "text", text: JSON.stringify({ name: "Vessie-Nucleo", version: "0.1.0", mode: "local-first" }) }]
  }));

  server.tool("content_check", "Verifica se um conteudo identificado por SHA-256 existe no cache.", {
    contentId: z.string().regex(/^sha256:[a-f0-9]{64}$/)
  }, async ({ contentId }) => ({
    content: [{ type: "text", text: JSON.stringify({ contentId, cached: await cache.has(contentId) }) }]
  }));

  server.tool("security_assess", "Avalia sinais basicos de risco; nao substitui antivirus.", {
    filename: z.string().max(255),
    size: z.number().int().nonnegative(),
    suspiciousSignals: z.array(z.string().max(200)).max(20).default([])
  }, async ({ filename, size, suspiciousSignals }) => {
    const extension = filename.includes(".") ? filename.slice(filename.lastIndexOf(".")) : "";
    return { content: [{ type: "text", text: JSON.stringify(risk.assess({ extension, fileSize: size, suspiciousSignals })) }] };
  });

  server.tool("security_scan_path", "Analise estatica defensiva (read-only, sem executar) de arquivo/diretorio.", {
    targetPath: z.string().min(1).max(500),
    executablesOnly: z.boolean().default(false),
    maxFiles: z.number().int().min(1).max(500).default(100)
  }, async ({ targetPath, executablesOnly, maxFiles }) => {
    const findings: unknown[] = [];
    let scanned = 0;
    for await (const file of walkFiles(path.resolve(targetPath))) {
      if (scanned >= maxFiles) break;
      const f = await analyzeFile(file);
      if (executablesOnly && !f.isExecutableLike) continue;
      findings.push(f);
      scanned++;
    }
    const summary = {
      scanned,
      quarantine: findings.filter((f: any) => f.recommendation === "quarantine").length,
      review: findings.filter((f: any) => f.recommendation === "review").length,
      allow: findings.filter((f: any) => f.recommendation === "allow").length,
      note: "Analise estatica apenas; nao executa arquivos; nao bloqueia SO."
    };
    return { content: [{ type: "text", text: JSON.stringify({ summary, findings: findings.slice(0, 100) }) }] };
  });

  server.tool("report_content", "Registra denuncia local sobre conteudo/peer para revisao.", {
    subject: z.string().min(1).max(200),
    details: z.string().min(1).max(2000),
    category: z.enum(["malware", "abuse", "copyright", "fraud", "other"])
  }, async ({ subject, details, category }) => {
    const report = { id: randomUUID(), subject, details, category, createdAt: new Date().toISOString(), status: "pending" };
    reports.push(report);
    await store.append(report);
    return { content: [{ type: "text", text: JSON.stringify(report) }] };
  });

  server.tool("reports_list", "Lista denuncias/relatorios locais persistidos (JSONL).", {
    limit: z.number().int().min(1).max(200).default(50)
  }, async ({ limit }) => {
    const items = await store.list(limit);
    return { content: [{ type: "text", text: JSON.stringify({ count: items.length, items }) }] };
  });

  server.tool("lmstudio_models", "Lista modelos disponiveis no servidor local LM Studio.", {}, async () => {
    try { return { content: [{ type: "text", text: JSON.stringify(await lm.models()) }] }; }
    catch (error) { return { content: [{ type: "text", text: `LM Studio indisponivel: ${String(error)}` }], isError: true }; }
  });

  return server;
}

export async function handleMcp(cache: LocalCache, reports: Array<Record<string, unknown>>, _req: Request, res: Response): Promise<void> {
  const server = createMcpServer(cache, reports);
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  res.on("close", () => { void transport.close(); void server.close(); });
  await server.connect(transport);
  await transport.handleRequest(_req, res, _req.body);
}
