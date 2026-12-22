import { createHash, randomBytes, createCipheriv, createDecipheriv } from "node:crypto";
import type { CipherGCM, DecipherGCM } from "node:crypto";

export function sha256(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}
export function encryptAesGcm(plain: Buffer, key: Buffer): { iv: string; tag: string; data: string } {
  if (![16, 24, 32].includes(key.length)) throw new Error("Chave AES invǭlida");
  const iv = randomBytes(12);
  const cipher = createCipheriv(`aes-${key.length * 8}-gcm` as "aes-256-gcm", key, iv) as unknown as CipherGCM;
  const data = Buffer.concat([cipher.update(plain), cipher.final()]);
  return { iv: iv.toString("hex"), tag: cipher.getAuthTag().toString("hex"), data: data.toString("base64") };
}
export function decryptAesGcm(payload: { iv: string; tag: string; data: string }, key: Buffer): Buffer {
  const decipher = createDecipheriv(`aes-${key.length * 8}-gcm` as "aes-256-gcm", key, Buffer.from(payload.iv, "hex")) as unknown as DecipherGCM;
  decipher.setAuthTag(Buffer.from(payload.tag, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(payload.data, "base64")), decipher.final()]);
}
