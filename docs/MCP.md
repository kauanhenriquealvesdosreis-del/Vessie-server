# Vessie-Nucleo MCP (uso recomendado)

## Endpoint local
- HTTP MCP: `http://127.0.0.1:4317/mcp`
- Auth: `Authorization: Bearer <VESSIE_API_TOKEN>`
- Health: `http://127.0.0.1:4317/health` (sem token)

## Subir o daemon
```powershell
Copy-Item .env.example .env
# editar .env e definir VESSIE_API_TOKEN (>= 24 chars)
npm install
npm run dev
```

## OpenCode (configurado)
Entrada adicionada em `~/.config/opencode/opencode.json` (`mcp.servers.vessie-nucleo`) usando:
- `Authorization: Bearer {env:VESSIE_API_TOKEN}` (sem segredo no arquivo)
- timeouts: startup 15s, catalog 60s, execution 120s

Recarregue/reinicie o OpenCode após definir `VESSIE_API_TOKEN` no ambiente.

## Ferramentas MCP
- `vessie_status` — status básico.
- `content_check` — verifica SHA-256 no cache local.
- `security_assess` — heurística rápida (não antivírus).
- `security_scan_path` — scan estático read-only (sem executar), com limite de arquivos.
- `report_content` — registra denúncia/relatório (memória + JSONL em `data/reports.jsonl`).
- `reports_list` — lista relatórios persistidos.
- `lmstudio_models` — lista modelos no LM Studio local.

## Segurança
- Não exponha a porta MCP na internet.
- Não execute arquivos suspeitos; use scan/quarentena.
- Scan é estático/defensivo; não bloqueia o SO globalmente.
