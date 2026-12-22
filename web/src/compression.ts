export async function compressBytes(input: Uint8Array): Promise<{ compressed: Uint8Array; ratio: number; ms: number }> {
  const start = performance.now();
  if (typeof CompressionStream === "undefined") {
    return { compressed: input, ratio: 1, ms: performance.now() - start };
  }
  const stream = new Blob([input]).stream().pipeThrough(new CompressionStream("gzip"));
  const compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  return { compressed, ratio: input.byteLength ? compressed.byteLength / input.byteLength : 1, ms: performance.now() - start };
}

export async function decompressBytes(input: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") return input;
  const stream = new Blob([input]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

export function chunkBytes(bytes: Uint8Array, chunkSize = 64 * 1024): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let i = 0; i < bytes.byteLength; i += chunkSize) out.push(bytes.slice(i, i + chunkSize));
  return out.length ? out : [new Uint8Array()];
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
