import { config } from "../core/config.js";

export class LMStudioClient {
  constructor(private readonly baseUrl = config.lmStudioUrl) {}
  async models(): Promise<unknown> {
    const response = await fetch(`${this.baseUrl.replace(/\\/$/, "")}/models`, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`LM Studio respondeu HTTP ${response.status}`);
    return response.json();
  }
  async chat(messages: Array<{ role: "system" | "user" | "assistant"; content: string }>): Promise<unknown> {
    const model = config.lmStudioModel;
    if (!model) throw new Error("Defina VESSIE_LMSTUDIO_MODEL no .env");
    const response = await fetch(`${this.baseUrl.replace(/\\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, messages, temperature: 0.4 }),
      signal: AbortSignal.timeout(120000)
    });
    if (!response.ok) throw new Error(`LM Studio respondeu HTTP ${response.status}`);
    return response.json();
  }
}
