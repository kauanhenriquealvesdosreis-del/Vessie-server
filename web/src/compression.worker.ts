self.onmessage = async (e: MessageEvent<{ name: string; bytes: ArrayBuffer }>) => {
  const { name, bytes } = e.data;
  const input = new Uint8Array(bytes);
  const start = performance.now();
  // hash
  const digest = await crypto.subtle.digest("SHA-256", input);
  const sha256 = [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
  // compress
  let compressed: Uint8Array;
  if (typeof CompressionStream === "undefined") {
    compressed = input;
  } else {
    const stream = new Blob([input]).stream().pipeThrough(new CompressionStream("gzip"));
    compressed = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  // chunk
  const chunkSize = 64 * 1024;
  const chunks = Math.max(1, Math.ceil(compressed.byteLength / chunkSize));
  const ms = performance.now() - start;
  (self as any).postMessage({
    name, size: input.byteLength, sha256,
    compressedBytes: compressed.byteLength,
    ratio: input.byteLength ? compressed.byteLength / input.byteLength : 1,
    chunks, chunkSize, compressionMs: ms
  });
};
