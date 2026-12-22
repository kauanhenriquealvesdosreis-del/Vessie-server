import { generateKeyPairSync, createHash } from "node:crypto";
export function createEphemeralIdentity(): { publicKey: string; privateKey: string; peerId: string } {
  const pair = generateKeyPairSync("ed25519");
  const publicKey = pair.publicKey.export({ type: "spki", format: "der" }).toString("base64");
  const privateKey = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const peerId = createHash("sha256").update(pair.publicKey.export({ type: "spki", format: "der" })).digest("hex");
  return { publicKey, privateKey, peerId };
}
