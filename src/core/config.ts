import "dotenv/config";
import path from "node:path";

function numberFromEnv(key: string, fallback: number): number {
  const value = Number(process.env[key]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const config = {
  env: process.env.NODE_ENV ?? "development",
  host: process.env.VESSIE_HOST ?? "127.0.0.1",
  port: numberFromEnv("VESSIE_PORT", 4317),
  dataDir: path.resolve(process.env.VESSIE_DATA_DIR ?? "./data"),
  cacheDir: path.resolve(process.env.VESSIE_CACHE_DIR ?? "./data/cache"),
  maxCacheMb: numberFromEnv("VESSIE_MAX_CACHE_MB", 2048),
  apiToken: process.env.VESSIE_API_TOKEN ?? "",
  lmStudioUrl: process.env.VESSIE_LMSTUDIO_URL ?? "http://127.0.0.1:1234/v1",
  lmStudioModel: process.env.VESSIE_LMSTUDIO_MODEL ?? "",
  p2pAppId: process.env.VESSIE_P2P_APP_ID ?? "vessie-nucleo",
  p2pRoom: process.env.VESSIE_P2P_ROOM ?? "vessie-main",
  enableP2P: process.env.VESSIE_ENABLE_P2P === "true",
  enableIpfs: process.env.VESSIE_ENABLE_IPFS === "true",
  enableWebTorrent: process.env.VESSIE_ENABLE_WEBTORRENT === "true",
  enableExperimentalRl: process.env.VESSIE_ENABLE_EXPERIMENTAL_RL === "true"
};

export function validateConfig(): void {
  if (!config.apiToken || config.apiToken.length < 24) {
    throw new Error("VESSIE_API_TOKEN ausente ou curto. Configure um segredo com pelo menos 24 caracteres no .env.");
  }
  if (config.host !== "127.0.0.1" && config.host !== "::1" && config.env !== "production") {
    throw new Error("Por segurança, desenvolvimento só pode escutar em loopback.");
  }
}
