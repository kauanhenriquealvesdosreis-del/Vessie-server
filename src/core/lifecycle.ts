import { logger } from "./logger.js";

export class Lifecycle {
  private shutdownHandlers: Array<() => Promise<void> | void> = [];
  add(handler: () => Promise<void> | void): void { this.shutdownHandlers.push(handler); }
  install(): void {
    const stop = async (signal: string) => {
      logger.info(`Recebido ${signal}; encerrando...`);
      for (const handler of this.shutdownHandlers.reverse()) {
        try { await handler(); } catch (error) { logger.error("Falha durante encerramento", error); }
      }
      process.exit(0);
    };
    process.once("SIGINT", () => void stop("SIGINT"));
    process.once("SIGTERM", () => void stop("SIGTERM"));
  }
}
