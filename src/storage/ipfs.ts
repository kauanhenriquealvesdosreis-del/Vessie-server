/**
 * Adaptador reservado para Helia. O daemon só instancia IPFS quando habilitado.
 * Esta base mantém o armazenamento local independente do ciclo de vida da rede.
 */
export interface DistributedStorage {
  add(bytes: Uint8Array): Promise<string>;
  get(cid: string): Promise<Uint8Array>;
}
export async function createHeliaStorage(): Promise<DistributedStorage> {
  const [{ createHelia }, { unixfs }] = await Promise.all([
    import("helia"),
    import("@helia/unixfs")
  ]);
  const node = await createHelia();
  const fs = unixfs(node);
  return {
    async add(bytes) { return (await fs.addBytes(bytes)).toString(); },
    async get(cid) {
      const { CID } = await import("multiformats/cid");
      const chunks: Uint8Array[] = [];
      for await (const chunk of fs.cat(CID.parse(cid))) chunks.push(chunk);
      const total = chunks.reduce((n, c) => n + c.length, 0);
      const output = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
      return output;
    }
  };
}
