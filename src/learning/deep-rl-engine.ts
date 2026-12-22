export interface Observation { suspiciousSignals: string[]; fileSize: number; extension: string; }
export interface RiskAssessment { score: number; verdict: "allow-cache" | "quarantine" | "manual-review"; reasons: string[]; }
export class DeepRLEngine {
  // Heurística explicável, NÃO é um antivírus nem um modelo de RL treinado.
  assess(input: Observation): RiskAssessment {
    const reasons: string[] = [];
    let score = 0;
    const ext = input.extension.toLowerCase();
    if ([".exe", ".dll", ".scr", ".bat", ".cmd", ".ps1", ".vbs", ".js", ".msi"].includes(ext)) {
      score += 35; reasons.push("Formato executável ou script");
    }
    if (input.fileSize > 500 * 1024 * 1024) { score += 10; reasons.push("Arquivo muito grande"); }
    if (input.suspiciousSignals.length) { score += Math.min(60, input.suspiciousSignals.length * 20); reasons.push(...input.suspiciousSignals); }
    const verdict = score >= 60 ? "quarantine" : score >= 30 ? "manual-review" : "allow-cache";
    return { score: Math.min(100, score), verdict, reasons };
  }
}
