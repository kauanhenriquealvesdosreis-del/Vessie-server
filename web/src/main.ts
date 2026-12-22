import { connectP2P } from "./p2p-client";
import "./style.css";

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header><div><small>LOCAL-FIRST / PEER NETWORK</small><h1>Vessie-Nucleo</h1><p>Seu nó local de armazenamento e comunicação distribuída.</p></div><span id="status">Verificando núcleo...</span></header>
  <main>
    <section class="panel"><h2>Núcleo local</h2><p id="health">Aguardando resposta...</p><button id="refresh">Atualizar status</button></section>
    <section class="panel"><h2>Conteúdo local</h2><p>Catálogo de conteúdo endereçado por SHA-256.</p><button id="load">Carregar catálogo</button><pre id="catalog">Nenhum conteúdo carregado.</pre></section>
    <section class="panel"><h2>Rede P2P (experimental)</h2><p>Mensagens WebRTC via estratégia pública Trystero/Torrent.</p><input id="message" placeholder="Mensagem para a sala"><button id="send">Conectar e enviar</button><pre id="p2p">Desconectado.</pre></section>
    <section class="panel warning"><h2>Segurança</h2><p>O daemon local não executa arquivos recebidos. autorun.inf é rejeitado no importador. A avaliação de risco é heurística e não substitui antivírus.</p></section>
  </main>
  <footer>Vessie-Nucleo 0.1.0 · A interface é estática; o daemon permanece local.</footer>
`;

const apiBase = "http://127.0.0.1:4317";
function token() { return window.prompt("Token local VESSIE_API_TOKEN (não compartilhe):") ?? ""; }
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
    document.querySelector("#status")!.textContent = "Núcleo online";
    document.querySelector("#health")!.textContent = JSON.stringify(data, null, 2);
  } catch (e) {
    document.querySelector("#status")!.textContent = "Núcleo indisponível";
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
