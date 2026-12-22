import { connectP2P } from "./p2p-client";
import { createPool, deposit, withdraw, applyPoolDelta, snapshot } from "./fair-ledger";
import { compressBytes, chunkBytes, sha256Hex } from "./compression";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header><div><small>LOCAL-FIRST / PEER NETWORK / FAIR MARKET</small><h1>Vessie-Nucleo</h1><p>Seu n�� local de armazenamento e comunica��ǜo distribu��da.</p></div><div class="header-actions"><button id="theme-toggle" class="secondary">Tema B/W</button><span id="status">Verificando nǧcleo...</span></div></header>
  <main>
    <section class="panel"><h2>Nǧcleo local</h2><p id="health">Aguardando resposta...</p><button id="refresh">Atualizar status</button></section>
    <section class="panel"><h2>Conteǧdo local</h2><p>Catǭlogo de conteǧdo endere��ado por SHA-256.</p><button id="load">Carregar catǭlogo</button><pre id="catalog">Nenhum conteǧdo carregado.</pre></section>
    <section class="panel"><h2>Rede P2P (experimental)</h2><p>Mensagens WebRTC via estratǸgia pǧblica Trystero/Torrent.</p><input id="message" placeholder="Mensagem para a sala"><button id="send">Conectar e enviar</button><pre id="p2p">Desconectado.</pre></section>

    <section class="panel"><h2>Loja / Planos (valores claros)</h2>
      <p>Recursos grátis por padrão: compartilhamento P2P, catálogo local, chat de sala, verificação de hash. Planos pagos são opcionais.</p>
      <div class="cards">
        <div class="card"><strong>Grátis</strong><div class="price">R$ 0</div><small>Compartilhamento + catálogo + P2P básico</small><button class="buy" data-plan="free">Usar grátis</button></div>
        <div class="card"><strong>Pro</strong><div class="price">R$ 19/mês</div><small>Mais cache, prioridade, suporte</small><button class="buy" data-plan="pro" data-value="19">Selecionar</button></div>
        <div class="card"><strong>Storage</strong><div class="price">R$ 5 / 50GB</div><small>Créditos de armazenamento</small><button class="buy" data-plan="storage" data-value="5">Selecionar</button></div>
      </div>
      <p id="store-status" class="muted">Checkout real: configure um link de pagamento (Mercado Pago/Stripe/etc.) no código/config. Sem integração ativa = sem cobrança.</p>
    </section>

    <section class="panel"><h2>Exchange justo (100% transparente)</h2>
      <p>Sem taxa escondida (house edge = 0). Ganhos/perdas são distribuídos proporcionalmente ao valor depositado no pool. Simulação local auditável.</p>
      <div class="grid2">
        <label>Usuário<input id="fx-user" value="he"></label>
        <label>Valor (R$)<input id="fx-amount" type="number" min="1" step="1" value="100"></label>
      </div>
      <div class="row">
        <button id="fx-deposit">Depositar</button>
        <button id="fx-withdraw" class="secondary">Sacar</button>
      </div>
      <div class="grid2">
        <label>Delta do pool (R$) <small>(+ganho / -perda)</small><input id="fx-delta" type="number" step="1" value="50"></label>
        <button id="fx-apply">Aplicar liquidação justa</button>
      </div>
      <pre id="fx-out">Pool vazio.</pre>
    </section>

    <section class="panel"><h2>Transferência / Compressão (sem travar UI)</h2>
      <p>Compressão gzip no navegador + chunking para transmissão entre peers. Processamento assíncrono por chunks para evitar congelamento.</p>
      <input id="file-input" type="file">
      <div class="row"><button id="compress-btn">Comprimir + gerar chunks</button><button id="copy-manifest" class="secondary">Copiar manifesto</button></div>
      <pre id="compress-out">Nenhum arquivo processado.</pre>
    </section>

    <section class="panel"><h2>Anúncios / Monetização (slots)</h2>
      <p>Slots locais/configuráveis. Sem script externo automático. Você controla o provedor.</p>
      <div class="ad-slot" id="ad-top">Slot de anúncio #1 (reservado / configure seu provider)</div>
      <div class="ad-slot" id="ad-mid">Slot de anúncio #2 (afiliado/produto próprio)</div>
      <small class="muted">Dica: use afiliados/produtos próprios; não injete rede de anúncios sem revisar política/privacidade.</small>
    </section>

    <section class="panel warning"><h2>Seguran��a</h2><p>O daemon local nǜo executa arquivos recebidos. autorun.inf Ǹ rejeitado no importador. A avalia��ǜo de risco Ǹ heur��stica e nǜo substitui antiv��rus. Sem cobrança automática sem integração explícita.</p></section>
    <section class="panel"><h2>Conformidade (Brasil) / Transparência</h2>
      <p class="muted">Preços em BRL. Sem taxa escondida no pool (house edge 0%). Recursos grátis por padrão. Planos pagos só com checkout explícito. Dados pessoais: mínimo necessário (LGPD) — sem coleta automática nesta página estática. Antes de vender/operar: publicar Termos, Política de Privacidade, contato/CNPJ (quando aplicável), política de reembolso e regras do serviço.</p>
    </section>
  </main>
  <footer>Vessie-Nucleo 0.1.0 �� A interface Ǹ estǭtica; o daemon permanece local. Exchange justa: house edge 0%, liquidação proporcional ao depósito.</footer>
`;

const themeKey = "vessie-theme";
function applyTheme(theme: "dark" | "light") {
  document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "dark");
  const btn = document.querySelector<HTMLButtonElement>("#theme-toggle");
  if (btn) btn.textContent = theme === "light" ? "Tema: Claro" : "Tema: Escuro";
}
const savedTheme = (localStorage.getItem(themeKey) as "dark" | "light" | null) ?? "dark";
applyTheme(savedTheme);
document.querySelector("#theme-toggle")?.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
  localStorage.setItem(themeKey, next);
  applyTheme(next);
});

const apiBase = "http://127.0.0.1:4317";
function token() { return window.prompt("Token local VESSIE_API_TOKEN (nǜo compartilhe):") ?? ""; }
let authToken = "";
async function api(path: string) {
  if (!authToken) authToken = token();
  const response = await fetch(apiBase + path, { headers: { Authorization: `Bearer ${authToken}` } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}
async function refresh() {
  try {
    const data = await api("/api/status");
    document.querySelector("#status")!.textContent = "Nǧcleo online";
    document.querySelector("#health")!.textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    document.querySelector("#status")!.textContent = "Nǧcleo indispon��vel";
    document.querySelector("#health")!.textContent = String(e);
  }
}
document.querySelector("#refresh")!.addEventListener("click", () => void refresh());
document.querySelector("#load")!.addEventListener("click", async () => {
  try { document.querySelector("#catalog")!.textContent = JSON.stringify(await api("/api/content"), null, 2); }
  catch (e) { document.querySelector("#catalog")!.textContent = String(e); }
});
document.querySelector("#send")!.addEventListener("click", async () => {
  const output = document.querySelector("#p2p")!;
  try {
    const message = (document.querySelector<HTMLInputElement>("#message")!).value;
    const result = await connectP2P(message);
    output.textContent = result;
  } catch (e) { output.textContent = String(e); }
});
void refresh();

// Store
const storeStatus = document.querySelector<HTMLParagraphElement>("#store-status")!;
document.querySelectorAll<HTMLButtonElement>(".buy").forEach(btn => {
  btn.addEventListener("click", () => {
    const plan = btn.dataset.plan ?? "free";
    const value = btn.dataset.value;
    if (plan === "free") {
      storeStatus.textContent = "Plano Grátis ativo: compartilhamento, catálogo e P2P básico liberados sem pagamento.";
      return;
    }
    storeStatus.textContent = `Plano ${plan} selecionado (R$ ${value}). Checkout real não integrado neste build estático. Configure um link de pagamento para cobrar com segurança.`;
  });
});

// Fair pool
const pool = createPool();
function renderPool() {
  document.querySelector("#fx-out")!.textContent = JSON.stringify(snapshot(pool), null, 2);
}
function fxUser() { return (document.querySelector<HTMLInputElement>("#fx-user")!.value || "user").trim().slice(0, 40); }
function fxAmount() { return Number(document.querySelector<HTMLInputElement>("#fx-amount")!.value); }
function fxDelta() { return Number(document.querySelector<HTMLInputElement>("#fx-delta")!.value); }
document.querySelector("#fx-deposit")!.addEventListener("click", () => { try { deposit(pool, fxUser(), fxAmount()); renderPool(); } catch (e) { document.querySelector("#fx-out")!.textContent = String(e); } });
document.querySelector("#fx-withdraw")!.addEventListener("click", () => { try { withdraw(pool, fxUser(), fxAmount()); renderPool(); } catch (e) { document.querySelector("#fx-out")!.textContent = String(e); } });
document.querySelector("#fx-apply")!.addEventListener("click", () => { try { applyPoolDelta(pool, fxDelta()); renderPool(); } catch (e) { document.querySelector("#fx-out")!.textContent = String(e); } });
renderPool();

// Compression / chunking
let lastManifest = "";
document.querySelector("#compress-btn")!.addEventListener("click", async () => {
  const out = document.querySelector("#compress-out")!;
  const file = document.querySelector<HTMLInputElement>("#file-input")!.files?.[0];
  if (!file) { out.textContent = "Selecione um arquivo."; return; }
  out.textContent = "Processando em chunks...";
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const hash = await sha256Hex(bytes);
    const { compressed, ratio, ms } = await compressBytes(bytes);
    const chunks = chunkBytes(compressed, 64 * 1024);
    lastManifest = JSON.stringify({
      name: file.name, size: file.size, sha256: hash,
      compressedBytes: compressed.byteLength, ratio: +ratio.toFixed(4),
      chunks: chunks.length, chunkSize: 65536, compressionMs: +ms.toFixed(2),
      note: "Manifesto pronto para transmissão P2P por chunks; sem travar UI."
    }, null, 2);
    out.textContent = lastManifest;
  } catch (e) { out.textContent = String(e); }
});
document.querySelector("#copy-manifest")!.addEventListener("click", async () => {
  if (!lastManifest) return;
  try { await navigator.clipboard.writeText(lastManifest); document.querySelector("#compress-out")!.textContent = lastManifest + "\n\n[copiado]"; } catch { /* ignore */ }
});



