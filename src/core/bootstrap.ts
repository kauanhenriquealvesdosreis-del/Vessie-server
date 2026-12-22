import fs from "node:fs/promises";
import { config, validateConfig } from "./config.js";
import { logger } from "./logger.js";

export async function bootstrap(): Promise<void> {
  validateConfig();
  await fs.mkdir(config.dataDir, { recursive: true });
  await fs.mkdir(config.cacheDir, { recursive: true });
  logger.info("Diretórios locais preparados", { dataDir: config.dataDir, cacheDir: config.cacheDir });
}
