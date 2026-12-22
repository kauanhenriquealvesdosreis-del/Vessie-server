import express from "express";
import cors from "cors";
import helmet from "helmet";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./core/config.js";
import { bootstrap } from "./core/bootstrap.js";
import { logger } from "./core/logger.js";
import { Lifecycle } from "./core/lifecycle.js";
import { authenticate } from "./security/authentication.js";
import { LocalCache } from "./storage/local-cache.js";
import { Catalog } from "./storage/catalog.js";
import { assertSafeFilename } from "./security/sandbox.js";
import { contentId } from "./storage/content-addressing.js";
import { handleMcp } from "./mcp/server.js";
import { LMStudioClient } from "./ai/lmstudio.js";
import { DynamicMonitorManager } from "./monitor/dynamic-monitor.js";

await bootstrap();
const app = express();
const cache = new LocalCache(config.cacheDir, config.maxCacheMb * 1024 * 1024);
const catalog = new Catalog(path.join(config.dataDir, "catalog.sqlite"));
const reports: Array<Record<string, unknown>> = [];
const lifecycle = new Lifecycle();
const monitor = new DynamicMonitorManager();
lifecycle.add(() => catalog.close());
lifecycle.install();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: ["http://127.0.0.1:4317", "http://localhost:4317"], methods: ["GET", "POST"], allowedHeaders: ["Content-Type", "Authorization", "Mcp-Session-Id", "Mcp-Protocol-Version"] }));
app.use(express.json({ limit: "1mb" }));
app.get("/health", (_req, res) => res.json({ ok: true, name: "Vessie-Nucleo", version: "0.1.0" }));
app.use(authenticate);

app.get("/api/status", (_req, res) => res.json({
  name: "Vessie-Nucleo", version: "0.1.0", uptimeSeconds: Math.floor(process.uptime()),
  p2pEnabled: config.enableP2P, ipfsEnabled: config.enableIpfs, webTorrentEnabled: config.enableWebTorrent,
  note: "P2P e IPFS são opcionais e não iniciam sem configuração explícita."
}));

app.get("/api/content", (_req, res) => res.json(catalog.list()));

app.post("/api/content/import", express.raw({ type: "application/octet-stream", limit: `${config.maxCacheMb}mb` }), async (req, res) => {
  try {
    const name = assertSafeFilename(String(req.header("x-file-name") ?? "unnamed.bin"));
    const bytes = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
    const stored = await cache.put(name, bytes);
    catalog.add({ ...stored, createdAt: stored.storedAt });
    res.status(201).json(stored);
  } catch (error) { res.status(400).json({ error: String(error) }); }
});

app.get("/api/content/:id", async (req, res) => {
  try {
    const bytes = await cache.get(req.params.id);
    res.setHeader("content-type", "application/octet-stream");
    res.setHeader("content-length", bytes.length);
    res.send(bytes);
  } catch (error) { res.status(404).json({ error: String(error) }); }
});

app.get("/api/ai/models", async (_req, res) => {
  try { res.json(await new LMStudioClient().models()); }
  catch (error) { res.status(503).json({ error: String(error) }); }
});

// Dynamic Monitor (software delta frames, no driver)
app.post("/api/monitor/sessions", express.json({ limit: "1mb" }), (req, res) => {
  try {
    const { width, height, tileSize, keyframeEvery, fullFrameThreshold } = req.body ?? {};
    const session = monitor.create({ width: Number(width), height: Number(height), tileSize: Number(tileSize), keyframeEvery, fullFrameThreshold });
    res.status(201).json({ sessionId: session.id, config: session.config, stats: session.stats() });
  } catch (e) { res.status(400).json({ error: String(e) }); }
});
app.get("/api/monitor/sessions", (_req, res) => res.json({ sessions: monitor.list() }));
app.get("/api/monitor/sessions/:id/stats", (req, res) => {
  const s = monitor.get(req.params.id);
  if (!s) return res.status(404).json({ error: "session_not_found" });
  res.json(s.stats());
});
app.post("/api/monitor/sessions/:id/frame", express.json({ limit: "8mb" }), (req, res) => {
  try {
    const s = monitor.get(req.params.id);
    if (!s) return res.status(404).json({ error: "session_not_found" });
    const b64 = String(req.body?.frameBase64 ?? "");
    if (!b64) return res.status(400).json({ error: "frameBase64_required" });
    const frame = Buffer.from(b64, "base64");
    const result = s.pushFrame(frame);
    res.json(result);
  } catch (e) { res.status(400).json({ error: String(e) }); }
});
app.post("/api/monitor/sessions/:id/stop", (req, res) => {
  const ok = monitor.stop(req.params.id);
  if (!ok) return res.status(404).json({ error: "session_not_found" });
  res.json({ stopped: true, sessionId: req.params.id });
});

app.post("/mcp", async (req, res) => {
  try { await handleMcp(cache, reports, req, res); }
  catch (error) { logger.error("Erro no endpoint MCP", error); if (!res.headersSent) res.status(500).json({ error: "mcp_error" }); }
});

const server = app.listen(config.port, config.host, () => {
  logger.info(`Vessie-Nucleo ativo em http://${config.host}:${config.port}`);
  logger.info(`MCP: http://${config.host}:${config.port}/mcp`);
});
lifecycle.add(() => new Promise<void>(resolve => server.close(() => resolve())));
