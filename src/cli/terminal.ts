import readline from "node:readline";
import { commands } from "./commands.js";
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "vessie> " });
console.log("Vessie-Nucleo CLI — digite help");
rl.prompt();
rl.on("line", line => {
  const command = line.trim().toLowerCase();
  if (command === "quit" || command === "exit") { rl.close(); return; }
  if (command === "help" || !command) console.table(commands);
  else if (command === "status") console.log("Consulte http://127.0.0.1:4317/health");
  else if (command === "peers") console.log("Nenhum peer local: cliente P2P web é opcional.");
  else if (command === "content") console.log("Consulte GET /api/content com token Bearer.");
  else console.log("Comando desconhecido. Digite help.");
  rl.prompt();
});
