export interface SyncEnvelope { version: 1; sender: string; createdAt: string; ciphertext: string; }
export function validateEnvelope(value: unknown): value is SyncEnvelope {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return item.version === 1 && typeof item.sender === "string" &&
    typeof item.createdAt === "string" && typeof item.ciphertext === "string";
}
