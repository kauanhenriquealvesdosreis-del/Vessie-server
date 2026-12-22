export interface P2PTransport {
  send(peerId: string, payload: Uint8Array): Promise<void>;
  close(): Promise<void>;
}
export class UnavailableTransport implements P2PTransport {
  async send(): Promise<void> { throw new Error("Transporte P2P nativo ainda não configurado; use o cliente web Trystero."); }
  async close(): Promise<void> {}
}
