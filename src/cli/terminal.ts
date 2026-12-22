import readline from "node:readline";
import { commands } from "./commands.js";
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "vessie> " });
console.log("Vessie-Nucleo CLI — digite help");
rl.prompt();
rl.on("line", line => {
  const trimmed = line.trim();
  const [commandToken, ...args] = trimmed.split(/\s+/);
  const command = (commandToken ?? "").toLowerCase();
  const arg = args.join(" ").trim();
  if (command === "quit" || command === "exit") { rl.close(); return; }
  if (command === "help" || !command) {
    console.table(commands);
    console.log("Scan (script): npm run scan -- --path <dir> --executables-only --out data/reports/scan.jsonl");
  } else if (command === "status") console.log("Consulte http://127.0.0.1:4317/health");
  else if (command === "peers") console.log("Nenhum peer local: cliente P2P web é opcional.");
  else if (command === "content") console.log("Consulte GET /api/content com token Bearer.");
  else if (command === "scan") {
    const target = arg || "<dir>";
    console.log("Scan estático (sem executar arquivos). Rode no terminal:");
    console.log(`npm run scan -- --path ${target} --executables-only --out data/reports/scan.jsonl`);
  } else console.log("Comando desconhecido. Digite help.");
  rl.prompt();
});
