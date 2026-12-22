import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import type { Request, Response } from "express";
import { LocalCache } from "../storage/local-cache.js";
import { DeepRLEngine } from "../learning/deep-rl-engine.js";
import { LMStudioClient } from "../ai/lmstudio.js";

export function createMcpServer(cache: LocalCache, reports: Array<Record<string, unknown>>) {
  const server = new McpServer({ name: "vessie-nucleo", version: "0.1.0" });
  const risk = new DeepRLEngine();
  const lm = new LMStudioClient();

  server.tool("vessie_status", "Retorna o status básico do núcleo local.", {}, async () => ({
    content: [{ type: "text", text: JSON.stringify({ name: "Vessie-Nucleo", version: "0.1.0", mode: "local-first" }) }]
  }));

  server.tool("content_check", "Verifica se um conteúdo identificado por SHA-256 existe no cache.", {
    contentId: z.string().regex(/^sha256:[a-f0-9]{64}$/)
  }, async ({ contentId }) => ({
    content: [{ type: "text", text: JSON.stringify({ contentId, cached: await cache.has(contentId) }) }]
  }));

  server.tool("security_assess", "Avalia sinais básicos de risco; não substitui antivírus.", {
    filename: z.string().max(255),
    size: z.number().int().nonnegative(),
    suspiciousSignals: z.array(z.string().max(200)).max(20).default([])
  }, async ({ filename, size, suspiciousSignals }) => {
    const extension = filename.includes(".") ? filename.slice(filename.lastIndexOf(".")) : "";
    return { content: [{ type: "text", text: JSON.stringify(risk.assess({ extension, fileSize: size, suspiciousSignals })) }] };
  });

  server.tool("report_content", "Registra denúncia local sobre conteúdo/peer para revisão.", {
    subject: z.string().min(1).max(200),
    details: z.string().min(1).max(2000),
    category: z.enum(["malware", "abuse", "copyright", "fraud", "other"])
  }, async ({ subject, details, category }) => {
    const report = { id: crypto.randomUUID(), subject, details, category, createdAt: new Date().toISOString(), status: "pending" };
    reports.push(report);
    return { content: [{ type: "text", text: JSON.stringify(report) }] };
  });

  server.tool("lmstudio_models", "Lista modelos disponíveis no servidor local LM Studio.", {}, async () => {
    try { return { content: [{ type: "text", text: JSON.stringify(await lm.models()) }] }; }
    catch (error) { return { content: [{ type: "text", text: `LM Studio indisponível: ${String(error)}` }], isError: true }; }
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
